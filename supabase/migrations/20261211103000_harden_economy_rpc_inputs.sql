-- Harden SECURITY DEFINER economy RPCs against NULL and non-finite numeric inputs.
-- These RPCs remain executable by authenticated users because they are intentional game actions;
-- ownership and wallet checks stay inside the functions.
do $$
declare
  v record;
  d text;
begin
  for v in
    select * from (values
      ('buy_ipo(uuid,bigint)', 'if p_shares<=0 then raise exception ''INVALID_SHARE_COUNT''; end if;', 'if p_shares is null or p_shares<=0 then raise exception ''INVALID_SHARE_COUNT''; end if;'),
      ('buy_market_order(uuid,numeric)', 'if p_quantity<=0 then raise exception ''INVALID_QUANTITY''; end if;', 'if p_quantity is null or p_quantity::text in (''NaN'',''Infinity'',''-Infinity'') or p_quantity<=0 then raise exception ''INVALID_QUANTITY''; end if;'),
      ('create_ipo(uuid,numeric,bigint)', 'if p_price<=0 or p_shares<=0 or p_shares>1000000 then raise exception ''INVALID_IPO''; end if;', 'if p_price is null or p_price::text in (''NaN'',''Infinity'',''-Infinity'') or p_price<=0 or p_shares is null or p_shares<=0 or p_shares>1000000 then raise exception ''INVALID_IPO''; end if;'),
      ('place_sell_order(uuid,numeric,numeric)', 'if p_quantity<=0 or p_price<=0 then raise exception ''INVALID_ORDER''; end if;', 'if p_quantity is null or p_quantity::text in (''NaN'',''Infinity'',''-Infinity'') or p_quantity<=0 or p_price is null or p_price::text in (''NaN'',''Infinity'',''-Infinity'') or p_price<=0 then raise exception ''INVALID_ORDER''; end if;'),
      ('trade_market_asset(text,text,numeric,uuid)', 'if p_quantity is null or p_quantity <= 0 or p_quantity > 1000000000 then', 'if p_quantity is null or p_quantity::text in (''NaN'',''Infinity'',''-Infinity'') or p_quantity <= 0 or p_quantity > 1000000000 then'),
      ('create_company(text,text,text)', 'if char_length(trim(p_name)) not between 2 and 48 then raise exception ''INVALID_COMPANY_NAME''; end if;', 'if p_name is null or char_length(trim(p_name)) not between 2 and 48 then raise exception ''INVALID_COMPANY_NAME''; end if;')
    ) as x(signature, old_sql, new_sql)
  loop
    select pg_get_functiondef(to_regprocedure('public.'||v.signature)) into d;
    if position(v.old_sql in d)=0 then
      raise exception 'Expected validation clause not found in %', v.signature;
    end if;
    execute replace(d,v.old_sql,v.new_sql);
  end loop;
  select pg_get_functiondef('public.create_company(text,text,text)'::regprocedure) into d;
  if position('if v_ticker !~ ''^[A-Z0-9]{2,6}$'' then raise exception ''INVALID_TICKER''; end if;' in d)=0 then
    raise exception 'Expected ticker validation clause not found';
  end if;
  execute replace(d,
    'if v_ticker !~ ''^[A-Z0-9]{2,6}$'' then raise exception ''INVALID_TICKER''; end if;',
    'if v_ticker is null or v_ticker !~ ''^[A-Z0-9]{2,6}$'' then raise exception ''INVALID_TICKER''; end if;');
end $$;
