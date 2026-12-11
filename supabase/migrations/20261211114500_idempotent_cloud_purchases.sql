-- Make order-book and IPO purchases safe to retry after network timeouts.
alter table public.trades add column if not exists request_id uuid;
alter table public.ipo_transactions add column if not exists request_id uuid;

create unique index if not exists trades_buyer_request_id_uidx
  on public.trades(buyer_id, request_id) where request_id is not null;
create unique index if not exists ipo_transactions_buyer_request_id_uidx
  on public.ipo_transactions(buyer_id, request_id) where request_id is not null;

create or replace function public.buy_market_order(
  p_order_id uuid, p_quantity numeric, p_request_id uuid
) returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_order public.market_orders%rowtype;
  v_total numeric(20,2);
  v_fee numeric(20,2);
  v_trade uuid;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null then raise exception 'REQUEST_ID_REQUIRED'; end if;
  if p_quantity is null or p_quantity::text in ('NaN','Infinity','-Infinity') or p_quantity<=0 then
    raise exception 'INVALID_QUANTITY';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user::text || ':' || p_request_id::text, 0)
  );
  select id into v_trade from public.trades where buyer_id=v_user and request_id=p_request_id;
  if found then return v_trade; end if;
  select * into v_order from public.market_orders where id=p_order_id and status='open' for update;
  if not found then raise exception 'ORDER_NOT_AVAILABLE'; end if;
  if v_order.seller_id=v_user then raise exception 'CANNOT_BUY_OWN_ORDER'; end if;
  if v_order.remaining<p_quantity then raise exception 'INSUFFICIENT_ORDER_REMAINDER'; end if;
  v_total:=round(v_order.price*p_quantity,2);
  v_fee:=round(v_total*0.005,2);
  perform 1 from public.wallets where user_id=v_user and cash>=v_total+v_fee for update;
  if not found then raise exception 'INSUFFICIENT_FUNDS'; end if;
  update public.wallets set cash=cash-v_total-v_fee,updated_at=now() where user_id=v_user;
  insert into public.wallets(user_id,cash) values(v_order.seller_id,0) on conflict do nothing;
  update public.wallets set cash=cash+v_total,updated_at=now() where user_id=v_order.seller_id;
  insert into public.holdings(user_id,token_id,amount) values(v_user,v_order.token_id,p_quantity)
    on conflict(user_id,token_id) do update
    set amount=public.holdings.amount+excluded.amount,updated_at=now();
  update public.market_orders set remaining=remaining-p_quantity,
    status=case when remaining-p_quantity=0 then 'filled' else 'open' end where id=p_order_id;
  insert into public.trades(buyer_id,seller_id,token_id,quantity,unit_price,total,fee,request_id)
    values(v_user,v_order.seller_id,v_order.token_id,p_quantity,v_order.price,v_total,v_fee,p_request_id)
    returning id into v_trade;
  return v_trade;
end;
$function$;

create or replace function public.buy_ipo(
  p_offering_id uuid, p_shares bigint, p_request_id uuid
) returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid:=auth.uid();
  v_offer public.ipo_offerings%rowtype;
  v_total numeric(20,2);
  v_tx uuid;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_request_id is null then raise exception 'REQUEST_ID_REQUIRED'; end if;
  if p_shares is null or p_shares<=0 then raise exception 'INVALID_SHARE_COUNT'; end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user::text || ':' || p_request_id::text, 0)
  );
  select id into v_tx from public.ipo_transactions where buyer_id=v_user and request_id=p_request_id;
  if found then return v_tx; end if;
  select * into v_offer from public.ipo_offerings where id=p_offering_id and status='open' for update;
  if not found then raise exception 'IPO_CLOSED'; end if;
  if v_offer.remaining_shares<p_shares then raise exception 'NOT_ENOUGH_SHARES'; end if;
  v_total:=round(v_offer.price*p_shares,2);
  perform 1 from public.wallets where user_id=v_user and cash>=v_total for update;
  if not found then raise exception 'INSUFFICIENT_FUNDS'; end if;
  update public.wallets set cash=cash-v_total,updated_at=now() where user_id=v_user;
  update public.companies set treasury=treasury+v_total where id=v_offer.company_id;
  insert into public.company_equity(user_id,company_id,shares) values(v_user,v_offer.company_id,p_shares)
    on conflict(user_id,company_id) do update
    set shares=public.company_equity.shares+excluded.shares;
  update public.ipo_offerings set remaining_shares=remaining_shares-p_shares,
    status=case when remaining_shares-p_shares=0 then 'filled' else 'open' end where id=p_offering_id;
  insert into public.ipo_transactions(offering_id,buyer_id,shares,unit_price,total,request_id)
    values(p_offering_id,v_user,p_shares,v_offer.price,v_total,p_request_id)
    returning id into v_tx;
  return v_tx;
end;
$function$;

revoke all on function public.buy_market_order(uuid,numeric) from public, anon, authenticated;
revoke all on function public.buy_ipo(uuid,bigint) from public, anon, authenticated;
revoke all on function public.buy_market_order(uuid,numeric,uuid) from public, anon, authenticated;
revoke all on function public.buy_ipo(uuid,bigint,uuid) from public, anon, authenticated;
grant execute on function public.buy_market_order(uuid,numeric,uuid) to authenticated;
grant execute on function public.buy_ipo(uuid,bigint,uuid) to authenticated;
