(() => {
  'use strict';

  const STORAGE_KEY = 'cripto_save';
  const STARTING_CASH = 2000;
  const TICK_MS = 30000;
  const cloudClient=window.supabase?.createClient('https://cqvjdspcahblvpiqugcv.supabase.co','sb_publishable_zvphrXMmni27BQHJ5JZk5Q_ABNr7SvD');
  let cloudUser=null,cloudProfile=null,cloudWallet=null,cloudCompanies=[],cloudTokens=[],cloudHoldings=[],cloudOrders=[],cloudIpos=[],cloudRanks=[],cloudMarketAssets=[],cloudMarketHoldings=[],cloudMarketTrades=[],cloudMarketHistory=[],authMode='login',liveChannel=null;
  const MAX_OFFLINE_MS = 7 * 24 * 60 * 60 * 1000;
  const fmt = value => new Intl.NumberFormat('ru-RU', {minimumFractionDigits:2, maximumFractionDigits:2}).format(Number(value) || 0) + ' $';
  const number = value => new Intl.NumberFormat('ru-RU', {maximumFractionDigits:2}).format(Number(value) || 0);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const now = () => Date.now();

  const BASE_COINS = [
    {id:'BTC',name:'Bitcoin',icon:'₿',color:'#f59e0b',price:642.50,supply:21000000,volatility:1.9,change:0,description:'Цифровое золото'},
    {id:'ETH',name:'Ethereum',icon:'◆',color:'#9388ff',price:318.20,supply:120000000,volatility:2.5,change:0,description:'Смарт-контракты'},
    {id:'TON',name:'Toncoin',icon:'◈',color:'#19a9ff',price:86.40,supply:500000000,volatility:3.1,change:0,description:'Быстрая сеть'},
    {id:'USDT',name:'Tether',icon:'₮',color:'#00bd91',price:1,supply:1000000000,volatility:.08,change:0,description:'Стабильная монета'},
    {id:'SOL',name:'Solana',icon:'◎',color:'#9b72ff',price:145.80,supply:580000000,volatility:3.8,change:0,description:'Высокая пропускная способность'}
  ];
  const NAV = [
    ['market','⌂','Биржа'],['create','＋','Создать'],['portfolio','▣','Портфель'],
    ['analytics','▥','Аналитика'],['achievements','✦','Достижения'],['investors','♙','Инвесторы'],['government','⚖','Налоги'],
    ['exchanges','⇄','Биржи'],['economy','▤','Экономика'],['companies','▦','Компании'],['p2p','⇄','P2P-рынок'],['ipo','◈','IPO'],['leaderboard','♛','Рейтинг'],['settings','⚙','Настройки']
  ];
  const EXCHANGES = [
    {name:'CRIPTO Global',fee:0,reach:100,icon:'🌐'},
    {name:'NorthX',fee:250,reach:25,icon:'🧭'},
    {name:'BluePeak',fee:500,reach:40,icon:'🔷'},
    {name:'Nova Markets',fee:850,reach:60,icon:'🚀'},
    {name:'Aurora Exchange',fee:1200,reach:85,icon:'🌌'}
  ];
  const RIVALS = [
    {name:'@mihatr9',cash:1441.61,coins:3,rep:72},
    {name:'@Mashulik_tr',cash:988.02,coins:2,rep:64},
    {name:'@surdo78',cash:973.18,coins:4,rep:58},
    {name:'@r_omhj',cash:940.90,coins:2,rep:51}
  ];

  const seedHistory = price => Array.from({length:32},(_,i)=>price*(.94+i*.0018+Math.sin(i*1.43)*.012));
  function newGame() {
    return {
      version:2, playerName:'Трейдер', cash:STARTING_CASH, coins:BASE_COINS.map(c=>({...c,owned:0,history:seedHistory(c.price),volume:0,dayOpen:c.price})),
      created:[], transactions:[{type:'Стартовый капитал',amount:STARTING_CASH,detail:'Новый аккаунт',time:now()}],
      listings:[], taxRate:5, contract:false, reputation:10, totalEarned:0, totalTax:0,
      achievementClaims:[], dailyTaskDate:'', dailyTaskClaims:[], traderXp:0, traderLevel:1, vipRewardDate:'',
      lastSeen:now(),lastIncomeAt:now(),lastMarketTick:now(),investorOffers:[],investorCooldown:0, marketVolume:0,
      debt:0,debtUpdatedAt:now(),marketingLevel:0,marketingUntil:0,npcTrades:0,economyEvents:[],crisisUntil:0,crisisName:'',bankrupt:false
    };
  }
  function loadGame() {
    try {
      const raw=JSON.parse(localStorage.getItem(STORAGE_KEY));
      if(!raw || !Array.isArray(raw.coins)) return newGame();
      const game={...newGame(),...raw};
      game.coins=BASE_COINS.map(base=>{
        const old=(raw.coins||[]).find(c=>c.id===base.id)||{};
        return {...base,...old,history:Array.isArray(old.history)&&old.history.length?old.history:seedHistory(old.price||base.price),owned:Number(old.owned)||0};
      });
      game.created=Array.isArray(raw.created)?raw.created.map(c=>({...c,owned:Number(c.owned)||0,level:Math.max(1,Number(c.level)||1),volatility:Number(c.volatility)||Number(c.vol)||2.2,description:c.description||c.desc||'Твой проект',history:Array.isArray(c.history)&&c.history.length?c.history:seedHistory(c.price||1)})):[];
      game.transactions=Array.isArray(raw.transactions)?raw.transactions:[];
      game.achievementClaims=Array.isArray(raw.achievementClaims)?raw.achievementClaims:[];
      game.traderXp=Math.max(0,Number(raw.traderXp)||0);game.traderLevel=Math.max(1,Math.floor(Math.sqrt(game.traderXp/250))+1);game.vipRewardDate=String(raw.vipRewardDate||'');
      game.dailyTaskDate=String(raw.dailyTaskDate||'');game.dailyTaskClaims=Array.isArray(raw.dailyTaskClaims)?raw.dailyTaskClaims:[];
      game.listings=Array.isArray(raw.listings)?raw.listings:[];
      game.lastSeen=Number(raw.lastSeen)||now();
      game.lastIncomeAt=Number(raw.lastIncomeAt)||game.lastSeen;
      game.lastMarketTick=Number(raw.lastMarketTick)||now();
      game.reputation=Number(raw.reputation)||10;
      game.taxRate=raw.contract?2:(Number(raw.taxRate)||5);
      game.totalEarned=Number(raw.totalEarned)||0;
      game.totalTax=Number(raw.totalTax)||0;
      game.cash=Math.max(0,Number(raw.cash)||0);
      game.investorOffers=Array.isArray(raw.investorOffers)?raw.investorOffers:[];
      game.debt=Math.max(0,Number(raw.debt)||0);game.debtUpdatedAt=Number(raw.debtUpdatedAt)||now();
      game.marketingLevel=Math.max(0,Number(raw.marketingLevel)||0);game.marketingUntil=Number(raw.marketingUntil)||0;
      game.npcTrades=Math.max(0,Number(raw.npcTrades)||0);game.economyEvents=Array.isArray(raw.economyEvents)?raw.economyEvents:[];
      game.crisisUntil=Number(raw.crisisUntil)||0;game.crisisName=String(raw.crisisName||'');game.bankrupt=Boolean(raw.bankrupt);
      return game;
    } catch { return newGame(); }
  }

  let state=loadGame();
  let currentPage='market';
  let selectedRange=24;
  let activeChartCoin='BTC';
  let toastTimer;
  let pendingTrade=null;
  let lastRender=0;

  function allCoins(){return [...state.coins,...state.created];}
  async function syncOnline(){
    if(!cloudUser)return;
    const uid=cloudUser.id;
    const rs=await Promise.all([
      cloudClient.from('profiles').select('username').eq('id',uid).single(),
      cloudClient.from('wallets').select('cash').eq('user_id',uid).single(),
      cloudClient.from('companies').select('*').order('created_at',{ascending:false}),
      cloudClient.from('tokens').select('id,company_id,name,ticker,last_price,total_supply').eq('is_listed',true),
      cloudClient.from('holdings').select('token_id,amount').eq('user_id',uid),
      cloudClient.from('market_orders').select('id,seller_id,token_id,remaining,price,tokens(name,ticker)').eq('status','open'),
      cloudClient.from('ipo_offerings').select('id,company_id,price,remaining_shares,companies(name,ticker,owner_id)').eq('status','open'),
      cloudClient.rpc('get_global_leaderboard'),
      cloudClient.from('market_assets').select('ticker,name,game_price,icon,description').order('ticker'),
      cloudClient.from('market_asset_holdings').select('ticker,amount').eq('user_id',uid),
      cloudClient.from('market_asset_trades').select('id,ticker,side,quantity,unit_price,total,fee,created_at').order('created_at',{ascending:false}).limit(12),
      cloudClient.from('market_asset_price_history').select('ticker,price,side,recorded_at').order('recorded_at',{ascending:false}).limit(160)
    ]);
    for(const x of rs){if(x.error)throw x.error;}
    cloudProfile=rs[0].data;cloudWallet=rs[1].data;cloudCompanies=rs[2].data||[];cloudTokens=rs[3].data||[];cloudHoldings=rs[4].data||[];cloudOrders=rs[5].data||[];cloudIpos=rs[6].data||[];cloudRanks=rs[7].data||[];cloudMarketAssets=rs[8].data||[];cloudMarketHoldings=rs[9].data||[];cloudMarketTrades=rs[10].data||[];cloudMarketHistory=rs[11].data||[];
    const el=document.getElementById('cloudBalance');el.hidden=false;el.textContent='ONLINE · '+fmt(cloudWallet.cash);
    document.getElementById('profileButton').textContent=(cloudProfile.username||'U').slice(0,1).toUpperCase();
    render();
  }
  function startLiveUpdates(){
    if(!cloudUser)return;
    if(liveChannel)cloudClient.removeChannel(liveChannel);
    liveChannel=cloudClient.channel('cripto-live-'+cloudUser.id)
      .on('postgres_changes',{event:'*',schema:'public',table:'market_orders'},()=>syncOnline().catch(e=>console.warn(e)))
      .on('postgres_changes',{event:'*',schema:'public',table:'ipo_offerings'},()=>syncOnline().catch(e=>console.warn(e)))
      .on('postgres_changes',{event:'*',schema:'public',table:'companies'},()=>syncOnline().catch(e=>console.warn(e)))
      .on('postgres_changes',{event:'*',schema:'public',table:'trades'},()=>syncOnline().catch(e=>console.warn(e)))
      .on('postgres_changes',{event:'*',schema:'public',table:'market_assets'},()=>syncOnline().catch(e=>console.warn(e)))
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'market_asset_price_history'},()=>syncOnline().catch(e=>console.warn(e)))
      .subscribe();
  }
  async function loginWithTelegram(){
    const telegram=window.Telegram?.WebApp;
    if(!telegram?.initData)throw new Error('Открой CRIPTO через Telegram-бота.');
    telegram.ready();
    const {data,error}=await cloudClient.functions.invoke('telegram-auth',{body:{initData:telegram.initData}});
    if(error)throw error;
    if(!data?.access_token||!data?.refresh_token)throw new Error(data?.error||'Telegram не подтвердил вход.');
    const {error:sessionError}=await cloudClient.auth.setSession({access_token:data.access_token,refresh_token:data.refresh_token});
    if(sessionError)throw sessionError;
    return true;
  }
  async function initOnline(){
    if(!cloudClient)return;
    const telegram=window.Telegram?.WebApp;
    if(telegram){telegram.ready();telegram.expand();}
    const telegramButton=document.getElementById('telegramLogin');
    const telegramHint=document.getElementById('telegramAuthHint');
    if(telegramButton&&telegram?.initData){telegramButton.hidden=false;if(telegramHint)telegramHint.hidden=false;}
    cloudClient.auth.onAuthStateChange((_event,session)=>setTimeout(async()=>{
      cloudUser=session?.user||null;
      if(cloudUser){try{await syncOnline();startLiveUpdates();notify('Аккаунт подключён.')}catch(e){notify(e.message)}}
      else{if(liveChannel){cloudClient.removeChannel(liveChannel);liveChannel=null;}cloudProfile=null;cloudWallet=null;cloudCompanies=[];cloudTokens=[];cloudHoldings=[];cloudOrders=[];cloudIpos=[];cloudRanks=[];cloudMarketAssets=[];cloudMarketHoldings=[];cloudMarketTrades=[];cloudMarketHistory=[];document.getElementById('cloudBalance').hidden=true;document.getElementById('profileButton').textContent='U';render();}
    },0));
    const s=await cloudClient.auth.getSession();
    if(s.data.session){cloudUser=s.data.session.user;try{await syncOnline();startLiveUpdates()}catch(e){notify(e.message)}}
    else if(telegram?.initData){try{await loginWithTelegram()}catch(e){console.warn('Telegram auth:',e);notify('Не удалось войти через Telegram: '+e.message)}}
  }

  function coinById(id){return allCoins().find(c=>c.id===id);}
  function portfolioValue(){return allCoins().reduce((sum,c)=>sum+c.owned*c.price,0);}
  function totalWealth(){return state.cash+portfolioValue();}
  function record(type,amount,detail='') {
    state.transactions.unshift({type,amount,detail,time:now()});
    state.transactions=state.transactions.slice(0,100);
  }
  function xpForLevel(level){return Math.pow(Math.max(1,level)-1,2)*250;}
  function careerTitle(level){return level>=20?'Легенда':level>=15?'Элита':level>=10?'Профессионал':level>=7?'Эксперт':level>=5?'Трейдер':level>=3?'Аналитик':level>=2?'Любитель':'Новичок';}
  const VIP_TIERS=[{level:1,name:'Standard',label:'Стандарт',fee:.005,reward:0},{level:3,name:'Silver',label:'Silver',fee:.0045,reward:100},{level:5,name:'Gold',label:'Gold',fee:.004,reward:200},{level:8,name:'Platinum',label:'Platinum',fee:.0035,reward:300},{level:12,name:'Diamond',label:'Diamond',fee:.003,reward:450},{level:16,name:'Elite',label:'Elite',fee:.0025,reward:600},{level:20,name:'Legend',label:'Legend',fee:.002,reward:800}];
  function vipTier(level=state.traderLevel||1){return VIP_TIERS.slice().reverse().find(t=>level>=t.level)||VIP_TIERS[0];}
  function vipFeeRate(){return vipTier().fee;}
  function grantXP(amount,reason){
    const gain=Math.max(0,Math.floor(Number(amount)||0));if(!gain)return false;
    const oldLevel=state.traderLevel||1;state.traderXp=(Number(state.traderXp)||0)+gain;
    state.traderLevel=Math.max(1,Math.floor(Math.sqrt(state.traderXp/250))+1);
    record('Опыт трейдера',gain,reason||'Карьерный опыт');
    if(state.traderLevel>oldLevel)notify('Новый уровень трейдера: '+state.traderLevel+' · '+careerTitle(state.traderLevel));
    return state.traderLevel>oldLevel;
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY,JSON.stringify(state)); } catch(error) { console.warn('CRIPTO save failed',error); }
    const balance=document.getElementById('headerBalance');
    if(balance) balance.textContent=(cloudUser?'SIM · ':'')+fmt(state.cash);
  }
  function notify(message) {
    const el=document.getElementById('toast');
    if(!el)return;
    el.textContent=message;el.classList.add('show');
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2600);
  }
  function passiveRatePerDay(coin) {
    if(!coin.created)return 0;
    return .0015 + Math.max(0,coin.level-1)*.0015;
  }
  function accrueOffline() {
    const elapsed=Math.max(0,Math.min(MAX_OFFLINE_MS,now()-(Number(state.lastIncomeAt)||Number(state.lastSeen)||now())));
    if(elapsed<1000)return;
    const days=elapsed/86400000;
    let gross=0;
    state.created.forEach(coin=>{gross += coin.owned*coin.price*passiveRatePerDay(coin)*days;});
    if(gross>0) {
      const tax=gross*state.taxRate/100, net=gross-tax;
      state.cash+=net;state.totalEarned+=net;state.totalTax+=tax;
      record('Доход за время отсутствия',net,'Период: '+(days<1?number(days*24)+' ч.':number(days)+' дн.')+' · налог '+fmt(tax));
      state.reputation=Math.min(100,state.reputation+Math.floor(net/500));
      notify('Пока тебя не было: начислено '+fmt(net));
    }
    const marketSteps=Math.min(240,Math.floor(elapsed/TICK_MS));
    for(let i=0;i<marketSteps;i++) moveMarket(false);
    state.lastMarketTick=now();state.lastIncomeAt=now();state.lastSeen=now();save();
  }
  function moveMarket(renderAfter=true) {
    economyTick();
    allCoins().forEach(coin=>{
      const before=coin.price;
      const sentiment=(Math.random()-.49)*coin.volatility/100;
      const demand=(Math.random()-.5)*.0008;
      coin.price=Math.max(.01,coin.price*(1+sentiment+demand));
      coin.change=(coin.price-before)/before*100;
      coin.history.push(coin.price);
      if(coin.history.length>120)coin.history.shift();
      coin.volume=(coin.volume||0)+Math.random()*coin.price*2;
    });
    state.lastMarketTick=now();
    if(renderAfter && currentPage==='market') render();
  }
  function marketLoop() {
    const elapsed=now()-(state.lastMarketTick||now());
    if(elapsed>=TICK_MS) {
      const steps=Math.min(8,Math.floor(elapsed/TICK_MS));
      for(let i=0;i<steps;i++)moveMarket(false);
      save();
      if(currentPage==='market'||currentPage==='analytics')render();
    }
  }
  function earnPassive() {
    const elapsed=Math.max(0,Math.min(6*60*60*1000,now()-(state.lastIncomeAt||state.lastSeen||now())));
    if(elapsed<60000)return;
    const days=elapsed/86400000;
    let gross=0;
    state.created.forEach(coin=>gross+=coin.owned*coin.price*passiveRatePerDay(coin)*days);
    if(gross>0.005) {
      const tax=gross*state.taxRate/100,net=gross-tax;
      state.cash+=net;state.totalEarned+=net;state.totalTax+=tax;
      record('Пассивный доход',net,'Налог '+fmt(tax));
    }
    state.lastIncomeAt=now();state.lastSeen=now();save();
  }

  function stat(label,value,note='',glow=false) {
    return '<article class="card '+(glow?'card-glow':'')+'"><div class="stat-label">'+label+'</div><div class="stat-value">'+value+'</div><div class="stat-note">'+note+'</div></article>';
  }
  function pageHeader(title,subtitle,action='') {
    return '<div class="page-head"><div><h1>'+title+'</h1><div class="page-subtitle">'+subtitle+'</div></div>'+action+'</div>';
  }
  function navMarkup(items) {
    return items.map(([id,icon,label])=>'<button class="nav-link '+(currentPage===id?'active':'')+'" data-page="'+id+'"><span class="nav-icon">'+icon+'</span><span>'+label+'</span></button>').join('');
  }
  function setupNavigation() {
    document.getElementById('sidebarNav').innerHTML=navMarkup(NAV);
    document.getElementById('mobileNav').innerHTML=navMarkup(NAV);
  }
  function chartMarkup(coin) {
    return '<div class="chart-price blue">'+fmt(coin.price)+'</div><div class="mini">'+esc(coin.name)+' / USD · '+(coin.change>=0?'<span class="positive">▲ +':'<span class="negative">▼ ')+number(coin.change)+'%</span></div><div class="chart-wrap"><canvas id="priceChart" aria-label="График цены '+esc(coin.name)+'"></canvas></div><div class="chart-legend"><span>Старые сделки</span><span>Текущая цена</span></div>';
  }
  function drawChart() {
    const canvas=document.getElementById('priceChart');
    if(!canvas)return;
    const coin=coinById(activeChartCoin)||allCoins()[0];
    const rect=canvas.getBoundingClientRect(),ratio=window.devicePixelRatio||1;
    canvas.width=Math.max(1,Math.floor(rect.width*ratio));canvas.height=Math.max(1,Math.floor(rect.height*ratio));
    const ctx=canvas.getContext('2d');ctx.scale(ratio,ratio);
    const w=rect.width,h=rect.height,pad=12,data=(coin.history||[]).slice(-selectedRange);
    if(data.length<2)return;
    const min=Math.min(...data)*.985,max=Math.max(...data)*1.015,span=max-min||1;
    ctx.strokeStyle='#20385f';ctx.lineWidth=1;
    for(let i=0;i<4;i++){const y=pad+(h-pad*2)*i/3;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
    const points=data.map((v,i)=>({x:i/(data.length-1)*w,y:h-pad-(v-min)/span*(h-pad*2)}));
    const gradient=ctx.createLinearGradient(0,pad,0,h);gradient.addColorStop(0,'rgba(22,143,255,.35)');gradient.addColorStop(1,'rgba(22,143,255,0)');
    ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();ctx.fillStyle=gradient;ctx.fill();
    ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.strokeStyle='#1b9cff';ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.stroke();
    const last=points[points.length-1];ctx.beginPath();ctx.arc(last.x,last.y,4,0,Math.PI*2);ctx.fillStyle='#35d6ff';ctx.fill();
  }
  function orderBook(coin) {
    const spread=coin.price*.002;
    const asks=Array.from({length:4},(_,i)=>({price:coin.price+spread*(i+1),qty:Math.round(20+Math.random()*90)})).reverse();
    const bids=Array.from({length:4},(_,i)=>({price:coin.price-spread*(i+1),qty:Math.round(20+Math.random()*90)}));
    return '<div class="table-wrap"><table><thead><tr><th>Цена</th><th>Объём</th><th>Тип</th></tr></thead><tbody>'+asks.map(x=>'<tr><td class="negative">'+fmt(x.price)+'</td><td>'+number(x.qty)+'</td><td class="negative">Продажа</td></tr>').join('')+'<tr><td colspan="3" class="blue">Спред: '+fmt(spread*2)+'</td></tr>'+bids.map(x=>'<tr><td class="positive">'+fmt(x.price)+'</td><td>'+number(x.qty)+'</td><td class="positive">Покупка</td></tr>').join('')+'</tbody></table></div>';
  }
  function coinRows() {
    return allCoins().map(c=>'<div class="coin-row"><div class="coin-icon" style="color:'+esc(c.color)+'">'+esc(c.icon)+'</div><div><div class="coin-name">'+esc(c.name)+' <span class="ticker">$'+esc(c.id)+'</span></div><div class="coin-meta">'+esc(c.description||'Игровой актив')+' · '+number(c.supply)+' токенов</div></div><div class="coin-price">'+fmt(c.price)+'<div class="coin-change '+(c.change>=0?'positive':'negative')+'">'+(c.change>=0?'▲ +':'▼ ')+number(c.change)+'%</div></div><button class="button button-outline button-small" data-trade="buy" data-coin="'+esc(c.id)+'">Купить</button></div>').join('');
  }
  function sharedMarketMarkup() {
    if(!cloudUser)return '';
    const historyByTicker=ticker=>cloudMarketHistory.filter(point=>point.ticker===ticker).slice().sort((a,b)=>new Date(a.recorded_at)-new Date(b.recorded_at));
    const sparkline=ticker=>{
      const points=historyByTicker(ticker).slice(-24);
      if(points.length<2)return '<div class="market-sparkline empty">История формируется</div>';
      const values=points.map(point=>Number(point.price));
      const min=Math.min(...values),max=Math.max(...values),span=max-min||1;
      const coords=values.map((value,index)=>[index/(values.length-1)*100,28-(value-min)/span*24]);
      const path=coords.map((point,index)=>(index?'L':'M')+point[0].toFixed(1)+' '+point[1].toFixed(1)).join(' ');
      const delta=(values[values.length-1]-values[0])/values[0]*100;
      return '<div class="market-sparkline"><svg viewBox="0 0 100 30" preserveAspectRatio="none" role="img" aria-label="Динамика '+esc(ticker)+'"><path d="'+path+'" /></svg><span class="'+(delta>=0?'positive':'negative')+'">'+(delta>=0?'+':'')+number(delta)+'%</span></div>';
    };
    const rows=cloudMarketAssets.map(asset=>{
      const owned=Number(cloudMarketHoldings.find(item=>item.ticker===asset.ticker)?.amount||0);
      return '<div class="coin-row market-shared-row"><div class="coin-icon">'+esc(asset.icon||'◈')+'</div><div class="market-asset-info"><div class="coin-name">'+esc(asset.name)+' <span class="ticker">$'+esc(asset.ticker)+'</span></div><div class="coin-meta">'+esc(asset.description||'Общий игровой актив')+' · В портфеле: '+number(owned)+'</div>'+sparkline(asset.ticker)+'</div><div class="coin-price">'+fmt(asset.game_price)+'<div class="coin-meta">Серверная цена</div></div><div class="market-trade-controls"><input id="marketQty-'+esc(asset.ticker)+'" type="number" min="0.00000001" step="any" value="1" aria-label="Количество '+esc(asset.ticker)+'"><button class="button button-primary button-small" data-market-side="buy" data-market-ticker="'+esc(asset.ticker)+'">Купить</button><button class="button button-outline button-small" data-market-side="sell" data-market-ticker="'+esc(asset.ticker)+'">Продать</button></div></div>';
    }).join('');
    const trades=cloudMarketTrades.map(trade=>'<div class="contract-row"><span><b>'+esc(trade.ticker)+'</b> · '+(trade.side==='buy'?'Покупка':'Продажа')+' · '+number(trade.quantity)+' шт.</span><span>'+fmt(trade.total)+' · комиссия '+fmt(trade.fee)+'</span></div>').join('');
    return '<div class="section-head"><h2>Общий рынок CRIPTO</h2><span class="mini">Серверные котировки · ONLINE</span></div><section class="card"><div class="coin-list">'+(rows||'<div class="empty-state">Серверные активы пока недоступны.</div>')+'</div><div class="mini" style="margin-top:10px">Комиссия 0,5%. Баланс, цена и владение рассчитываются на сервере. Повторный запрос с тем же ключом не исполняется повторно.</div></section><div class="section-head"><h2>Мои сделки с базовыми активами</h2></div><section class="card">'+(trades||'<div class="empty-state">Сделок пока нет.</div>')+'</section>';
  }

  function marketPage() {
    const selected=coinById(activeChartCoin)||state.coins[0];
    const action='<button class="button" data-page="create">＋ Создать монету</button>';
    return pageHeader('Криптобиржа','Торговый терминал · виртуальные активы',action)+
      '<div class="grid stats-grid">'+
        stat('Свободный баланс',fmt(state.cash),'Доступно для сделок',true)+
        stat('Стоимость активов',fmt(portfolioValue()),'Текущая оценка')+
        stat('Общий капитал',fmt(totalWealth()),'Баланс + активы')+
        stat('Пассивный доход',fmt(state.totalEarned),'Всего заработано',true)+
      '</div>'+
      sharedMarketMarkup()+
      '<div class="terminal-grid">'+
        '<section class="card terminal-chart-card">'+
          '<div class="terminal-panel-head"><div><div class="eyebrow">РЫНОК / USD</div><h2>График котировок</h2></div><div class="terminal-live"><i></i> LIVE SIM</div></div>'+
          '<div class="terminal-asset-tabs">'+state.coins.map(c=>'<button class="segment '+(activeChartCoin===c.id?'active':'')+'" data-chart-coin="'+c.id+'">'+c.id+'</button>').join('')+'</div>'+
          '<div class="terminal-price-row"><div><div class="terminal-price">'+fmt(selected.price)+'</div><div class="mini">'+esc(selected.name)+' · '+esc(selected.id)+'/USD</div></div><div class="terminal-change '+(selected.change>=0?'positive':'negative')+'">'+(selected.change>=0?'▲ +':'▼ ')+number(selected.change)+'%</div></div>'+
          '<div class="segmented terminal-ranges">'+[[24,'1Д'],[48,'2Д'],[120,'5Д']].map(([n,l])=>'<button class="segment '+(selectedRange===n?'active':'')+'" data-range="'+n+'">'+l+'</button>').join('')+'</div>'+
          chartMarkup(selected)+
        '</section>'+
        '<section class="card terminal-ticket">'+
          '<div class="terminal-panel-head"><div><div class="eyebrow">БЫСТРАЯ СДЕЛКА</div><h2>Торговая панель</h2></div><span class="terminal-fee">Комиссия 0,5%</span></div>'+
          '<div class="terminal-selected-asset"><span class="coin-icon" style="color:'+esc(selected.color)+'">'+esc(selected.icon)+'</span><div><b>'+esc(selected.name)+'</b><div class="mini">$'+esc(selected.id)+'</div></div><strong>'+fmt(selected.price)+'</strong></div>'+
          '<div class="terminal-ticket-note">Выбери действие — количество токенов и подтверждение сделки задаются в торговом окне.</div>'+
          '<div class="terminal-ticket-actions"><button class="button terminal-buy" data-trade="buy" data-coin="'+esc(selected.id)+'">Купить '+esc(selected.id)+'</button><button class="button button-outline terminal-sell" data-trade="sell" data-coin="'+esc(selected.id)+'">Продать '+esc(selected.id)+'</button></div>'+
          '<div class="terminal-ticket-foot"><span>Доступный баланс</span><b>'+fmt(state.cash)+'</b></div>'+
          '<div class="terminal-ticket-foot"><span>В портфеле</span><b>'+number(selected.owned)+' '+esc(selected.id)+'</b></div>'+
        '</section>'+
      '</div>'+
      '<div class="terminal-lower-grid">'+
        '<section><div class="section-head"><h2>Рыночные активы</h2><span class="mini">'+allCoins().length+' монет</span></div><div class="coin-list">'+coinRows()+'</div></section>'+
        '<section><div class="section-head"><h2>Стакан заявок · '+esc(selected.id)+'</h2><span class="mini">Модельный рынок</span></div><section class="card terminal-orderbook">'+orderBook(selected)+'</section></section>'+
      '</div>'+
      '<section class="card terminal-company"><div><div class="eyebrow">РАЗВИТИЕ ПРОЕКТА</div><h2>Твоя компания</h2><p class="muted">Развивай собственные токены, привлекай инвесторов и выходи на новые торговые площадки.</p></div><div class="terminal-company-metric"><strong>'+state.created.length+'</strong><span>собственных токенов</span><div class="progress"><span style="width:'+Math.min(100,state.reputation)+'%"></span></div><small>Репутация '+state.reputation+'/100</small></div><button class="button" data-page="create">Запустить монету за 500 $</button></section>';
  }
  function createPage() {
    return pageHeader('Создать монету','Запусти собственный криптопроект')+
      '<div class="hero"><h2>🚀 Запуск монеты стоит 500 $</h2><p>Токен появится на CRIPTO Global. Получай доход с принадлежащих тебе токенов, повышай доходность, привлекай инвесторов и заключай игровые соглашения с регулятором.</p></div>'+
      '<div class="grid split-grid"><section class="card"><h2>Параметры нового токена</h2><div class="field-grid" style="margin-top:17px"><div class="field full"><label for="coinName">Название монеты</label><input id="coinName" maxlength="24" placeholder="Например, Nova Coin"></div><div class="field"><label for="coinTicker">Тикер (2–5 латинских букв)</label><input id="coinTicker" maxlength="5" placeholder="NOVA"></div><div class="field"><label for="coinIcon">Эмодзи-иконка</label><select id="coinIcon"><option>🚀</option><option>💎</option><option>🌙</option><option>⚡</option><option>🔥</option><option>🪙</option><option>🌐</option></select></div><div class="field full"><label for="coinSupply">Начальная эмиссия</label><select id="coinSupply"><option value="1000000">1 000 000 токенов</option><option value="10000000">10 000 000 токенов</option><option value="100000000">100 000 000 токенов</option></select></div></div><div class="notice" style="margin:17px 0">Стоимость запуска: <b>500 $</b>. На старте ты получишь 1 000 токенов своего проекта. Остальная эмиссия остаётся в резерве проекта.</div><button class="button" id="launchCoin">🚀 Запустить монету за 500 $</button></section>'+
      '<section class="card"><h2>Экономика запуска</h2><div style="height:14px"></div>'+stat('Твой баланс',fmt(state.cash),'После запуска: '+fmt(state.cash-500))+stat('Базовая доходность','0,15% / день','От рыночной стоимости твоих токенов')+'<div class="notice" style="margin-top:14px">Доход начисляется пропорционально времени, в том числе пока игра закрыта. Улучшения увеличивают базовую доходность.</div></section></div>';
  }
  function portfolioPage() {
    const assets=allCoins().filter(c=>c.owned>0).map(c=>({...c,marketValue:c.owned*c.price})).sort((a,b)=>b.marketValue-a.marketValue);
    const value=assets.reduce((sum,c)=>sum+c.marketValue,0);
    const wealth=state.cash+value;
    const dailyIncome=assets.reduce((sum,c)=>sum+(c.created?c.marketValue*passiveRatePerDay(c):0),0);
    const allocationTotal=value+Math.max(0,state.cash);
    const cashShare=allocationTotal>0?Math.max(0,state.cash)/allocationTotal*100:0;
    const palette=['#4f83ff','#21c995','#a78bfa','#f4b65f','#e879a8','#46b8d5','#9aa8bd'];
    let offset=0;
    const slices=assets.map((c,i)=>{
      const share=allocationTotal>0?c.marketValue/allocationTotal*100:0;
      const segment=palette[i%palette.length]+' '+offset.toFixed(2)+'% '+(offset+share).toFixed(2)+'%';
      offset+=share;
      return {coin:c,share,color:palette[i%palette.length],segment};
    });
    const ringParts=slices.map(x=>x.segment);
    if(cashShare>0)ringParts.push('#34445d '+offset.toFixed(2)+'% '+(offset+cashShare).toFixed(2)+'%');
    const ringStyle=ringParts.length?'background:conic-gradient('+ringParts.join(',')+')':'background:#263449';
    const sampleCount=Math.min(48,...assets.map(c=>c.history?.length||1));
    const trend=assets.length?Array.from({length:sampleCount},(_,i)=>assets.reduce((sum,c)=>{
      const history=c.history||[];
      const price=Number(history[Math.max(0,history.length-sampleCount+i)]??c.price);
      return sum+c.owned*(Number.isFinite(price)?price:c.price);
    },0)):[];
    const minTrend=Math.min(...trend),maxTrend=Math.max(...trend),trendSpan=maxTrend-minTrend||1;
    const trendPoints=trend.map((v,i)=>[trend.length>1?i/(trend.length-1)*100:50,92-(v-minTrend)/trendSpan*76]);
    const trendPath=trendPoints.map((p,i)=>(i?'L':'M')+p[0].toFixed(2)+' '+p[1].toFixed(2)).join(' ');
    const trendArea=trendPath+' L 100 100 L 0 100 Z';
    const transactions=state.transactions.slice(0,12);
    return pageHeader('Мой портфель','Контроль капитала, структуры активов и операций')+
      '<section class="portfolio-overview">'+
        '<div class="portfolio-total"><div class="eyebrow">СОВОКУПНЫЙ КАПИТАЛ</div><div class="portfolio-total-value">'+fmt(wealth)+'</div><div class="portfolio-total-caption"><span class="portfolio-live-dot"></span> Игровой баланс и рыночная стоимость активов</div><div class="portfolio-total-breakdown"><div><span>Денежные средства</span><b>'+fmt(state.cash)+'</b></div><div><span>Инвестировано в активы</span><b>'+fmt(value)+'</b></div></div></div>'+
        '<div class="portfolio-overview-stats"><div><span>Активов в портфеле</span><b>'+assets.length+'</b><small>Различных монет</small></div><div><span>Пассивный доход</span><b>'+fmt(state.totalEarned)+'</b><small>Всего после налогов</small></div><div><span>Потенциал в день</span><b>'+fmt(dailyIncome)+'</b><small>От собственных токенов</small></div></div>'+
      '</section>'+
      '<div class="portfolio-dashboard-grid">'+
        '<section class="card portfolio-performance"><div class="portfolio-section-head"><div><div class="eyebrow">ОЦЕНКА АКТИВОВ</div><h2>Динамика портфеля</h2></div><span class="portfolio-period">ИСТОРИЯ КОТИРОВОК</span></div>'+
          (trend.length>1?'<div class="portfolio-chart-value">'+fmt(value)+'</div><div class="portfolio-chart-label">Текущая стоимость монет</div><div class="portfolio-chart"><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Историческая оценка принадлежащих активов"><defs><linearGradient id="portfolioArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#4f83ff" stop-opacity=".28"/><stop offset="100%" stop-color="#4f83ff" stop-opacity="0"/></linearGradient></defs><path class="portfolio-chart-area" d="'+trendArea+'"/><path class="portfolio-chart-line" d="'+trendPath+'"/></svg></div><div class="portfolio-chart-foot"><span>Ранние значения</span><span>Последние котировки</span></div>':'<div class="portfolio-chart-empty">Купи первую монету — здесь появится динамика стоимости активов.</div>')+
        '</section>'+
        '<section class="card portfolio-allocation"><div class="portfolio-section-head"><div><div class="eyebrow">РАСПРЕДЕЛЕНИЕ</div><h2>Структура капитала</h2></div></div><div class="portfolio-allocation-visual"><div class="portfolio-donut" style="'+ringStyle+'"><div><b>'+fmt(allocationTotal)+'</b><span>Всего</span></div></div><div class="portfolio-allocation-legend"><div><i style="background:#34445d"></i><span>Деньги</span><b>'+cashShare.toFixed(1)+'%</b></div>'+slices.map(x=>'<div><i style="background:'+x.color+'"></i><span>'+esc(x.coin.id)+'</span><b>'+x.share.toFixed(1)+'%</b></div>').join('')+'</div></div>'+
          '<div class="portfolio-cash-line"><span>Свободные средства</span><b>'+fmt(state.cash)+'</b></div>'+
        '</section>'+
      '</div>'+
      '<div class="portfolio-section-head portfolio-assets-heading"><div><div class="eyebrow">ИНВЕСТИЦИИ</div><h2>Мои активы</h2></div><span class="portfolio-count">'+assets.length+' позиций</span></div>'+
      (assets.length?'<section class="portfolio-assets-list">'+assets.map((c,i)=>{
        const share=value>0?c.marketValue/value*100:0;
        const rate=passiveRatePerDay(c)*100;
        const upgradeCost=250*c.level;
        return '<article class="portfolio-asset-row"><div class="portfolio-asset-identity"><span class="portfolio-asset-icon" style="color:'+esc(c.color||palette[i%palette.length])+'">'+esc(c.icon)+'</span><div><b>'+esc(c.name)+'</b><small>$'+esc(c.id)+(c.created?' · Собственный токен':' · Рыночный актив')+'</small></div></div><div class="portfolio-asset-quantity"><b>'+number(c.owned)+'</b><small>Количество</small></div><div class="portfolio-asset-price"><b>'+fmt(c.price)+'</b><small>Цена за монету</small></div><div class="portfolio-asset-value"><b>'+fmt(c.marketValue)+'</b><small>'+share.toFixed(1)+'% портфеля</small><span class="portfolio-share-track"><i style="width:'+Math.min(100,share)+'%;background:'+palette[i%palette.length]+'"></i></span></div><div class="portfolio-asset-actions">'+(c.created?'<button class="button button-quiet button-small" data-upgrade="'+esc(c.id)+'">Улучшить · '+fmt(upgradeCost)+'</button>':'')+'<button class="button button-outline button-small" data-trade="sell" data-coin="'+esc(c.id)+'">Продать</button></div>'+(c.created?'<div class="portfolio-asset-income">Уровень '+c.level+' · доходность '+rate.toFixed(2)+'% в день · ≈ '+fmt(c.marketValue*passiveRatePerDay(c))+' / день</div>':'')+'</article>';
      }).join('')+'</section>':'<section class="card portfolio-empty"><div class="portfolio-empty-icon">◈</div><h3>Портфель пока пуст</h3><p>Приобрети первую монету на бирже, чтобы начать собирать инвестиционный портфель.</p><button class="button" data-page="market">Перейти на биржу</button></section>')+
      '<div class="portfolio-section-head portfolio-history-heading"><div><div class="eyebrow">АКТИВНОСТЬ</div><h2>Последние операции</h2></div><span class="portfolio-count">'+state.transactions.length+' записей</span></div>'+
      '<section class="card portfolio-history">'+(transactions.length?transactions.map(t=>{
        const positive=Number(t.amount)>=0;
        const date=new Date(t.time);
        const dateLabel=Number.isNaN(date.getTime())?'—':date.toLocaleString('ru-RU',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
        return '<div class="portfolio-transaction"><span class="portfolio-transaction-icon '+(positive?'is-positive':'is-negative')+'">'+(positive?'↙':'↗')+'</span><div class="portfolio-transaction-main"><b>'+esc(t.type)+'</b><small>'+esc(t.detail||'Операция в игре')+'</small></div><time>'+dateLabel+'</time><strong class="'+(positive?'positive':'negative')+'">'+(positive?'+':'')+fmt(Number(t.amount)||0)+'</strong></div>';
      }).join(''):'<div class="portfolio-history-empty">История операций появится после первой сделки или финансового события.</div>')+'</section>';
  }
  function analyticsPage() {
    const coins=allCoins();
    const tokens=state.created;
    const holdings=coins.filter(c=>c.owned>0).map(c=>({...c,marketValue:c.owned*c.price})).sort((a,b)=>b.marketValue-a.marketValue);
    const portfolio=holdings.reduce((sum,c)=>sum+c.marketValue,0);
    const wealth=totalWealth();
    const daily=tokens.reduce((sum,c)=>sum+c.owned*c.price*passiveRatePerDay(c),0);
    const trades=state.transactions.filter(t=>/^(Покупка|Продажа|Сделка с инвестором)/.test(t.type||''));
    const tradeCashFlow=trades.reduce((sum,t)=>sum+(Number(t.amount)||0),0);
    const positiveEvents=state.transactions.filter(t=>Number(t.amount)>0).length;
    const negativeEvents=state.transactions.filter(t=>Number(t.amount)<0).length;
    const volume=coins.reduce((sum,c)=>sum+(Number(c.volume)||0),0);
    const palette=['#6591ff','#21c995','#b18cff','#f3b65f','#e879a8','#46b8d5','#9aa8bd'];
    const chartCoins=coins.slice(0,7);
    const series=chartCoins.map((coin,index)=>{
      const values=(coin.history||[]).slice(-48).map(Number).filter(Number.isFinite);
      if(values.length<2)return null;
      const base=values[0]||1;
      return {coin,color:palette[index%palette.length],values:values.map(v=>(v/base-1)*100)};
    }).filter(Boolean);
    const allValues=series.flatMap(s=>s.values);
    const min=Math.min(0,...allValues),max=Math.max(0,...allValues),span=max-min||1;
    const paths=series.map(s=>{
      const points=s.values.map((v,i)=>[s.values.length>1?i/(s.values.length-1)*100:50,88-(v-min)/span*76]);
      return '<path d="'+points.map((p,i)=>(i?'L':'M')+p[0].toFixed(2)+' '+p[1].toFixed(2)).join(' ')+'" stroke="'+s.color+'"/>';
    }).join('');
    const recent=state.transactions.slice(0,10);
    const maxVolume=Math.max(1,...coins.map(c=>Number(c.volume)||0));
    return pageHeader('Аналитика','Рыночные показатели, доходность и активность')+
      '<div class="analytics-kpi-grid">'+
        '<section class="analytics-kpi analytics-kpi-primary"><span>Общий капитал</span><b>'+fmt(wealth)+'</b><small>Денежные средства + портфель</small></section>'+
        '<section class="analytics-kpi"><span>Стоимость активов</span><b>'+fmt(portfolio)+'</b><small>'+holdings.length+' позиций в портфеле</small></section>'+
        '<section class="analytics-kpi"><span>Пассивный доход</span><b>'+fmt(state.totalEarned)+'</b><small>Всего после налогов</small></section>'+
        '<section class="analytics-kpi"><span>Потенциал в день</span><b>'+fmt(daily*(1-state.taxRate/100))+'</b><small>При текущих ценах</small></section>'+
      '</div>'+
      '<div class="analytics-main-grid">'+
        '<section class="card analytics-chart-card"><div class="analytics-heading"><div><div class="eyebrow">ДИНАМИКА РЫНКА</div><h2>Изменение котировок</h2><p>Изменение цены относительно первого значения в истории</p></div><span class="analytics-live-tag"><i></i> SIMULATION</span></div>'+
          (series.length?'<div class="analytics-chart"><div class="analytics-chart-axis"><span>+'+number(max)+'%</span><span>0%</span><span>'+number(min)+'%</span></div><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Сравнение изменения котировок монет"><path class="analytics-zero-line" d="M0 '+(88-(0-min)/span*76).toFixed(2)+' H100"/>'+paths+'</svg></div><div class="analytics-legend">'+series.map(s=>'<span><i style="background:'+s.color+'"></i>'+esc(s.coin.id)+'</span>').join('')+'</div>':'<div class="analytics-empty">История котировок пока формируется.</div>')+
        '</section>'+
        '<section class="card analytics-summary-card"><div class="eyebrow">ФИНАНСОВОЕ СОСТОЯНИЕ</div><h2>Ключевые показатели</h2><div class="analytics-summary-row"><span>Свободные средства</span><b>'+fmt(state.cash)+'</b></div><div class="analytics-summary-row"><span>Долговые обязательства</span><b class="'+(state.debt>0?'negative':'positive')+'">'+fmt(state.debt)+'</b></div><div class="analytics-summary-row"><span>Чистый капитал за вычетом долга</span><b>'+fmt(wealth-state.debt)+'</b></div><div class="analytics-summary-row"><span>Репутация</span><b>'+state.reputation+' / 100</b></div><div class="analytics-reputation"><i style="width:'+Math.max(0,Math.min(100,state.reputation))+'%"></i></div><div class="analytics-summary-row"><span>Налоговая ставка</span><b>'+number(state.taxRate)+'%</b></div></section>'+
      '</div>'+
      '<div class="analytics-lower-grid">'+
        '<section class="card analytics-volume-card"><div class="analytics-heading"><div><div class="eyebrow">АКТИВНОСТЬ АКТИВОВ</div><h2>Объём торгов по монетам</h2><p>Накопленный игровой объём, если доступен</p></div><b class="analytics-volume-total">'+fmt(volume)+'</b></div>'+
          (coins.length?'<div class="analytics-volume-list">'+coins.slice().sort((a,b)=>(b.volume||0)-(a.volume||0)).slice(0,8).map(c=>'<div class="analytics-volume-row"><span class="analytics-volume-name"><b>'+esc(c.id)+'</b><small>'+esc(c.name)+'</small></span><div class="analytics-volume-track"><i style="width:'+Math.min(100,(Number(c.volume)||0)/maxVolume*100)+'%"></i></div><strong>'+fmt(Number(c.volume)||0)+'</strong></div>').join('')+'</div>':'<div class="analytics-empty">Нет данных об активах.</div>')+
        '</section>'+
        '<section class="card analytics-activity-card"><div class="eyebrow">ТОРГОВЫЕ ПОКАЗАТЕЛИ</div><h2>Рыночная активность</h2><div class="analytics-activity-number">'+number(trades.length)+'<small> торговых операций</small></div><div class="analytics-activity-split"><div><b class="positive">'+positiveEvents+'</b><span>Поступления</span></div><div><b class="negative">'+negativeEvents+'</b><span>Списания</span></div></div><div class="analytics-summary-row"><span>Общий объём рынка</span><b>'+fmt(state.marketVolume)+'</b></div><div class="analytics-summary-row"><span>Уплачено налогов</span><b>'+fmt(state.totalTax)+'</b></div><div class="analytics-summary-row"><span>Сделки NPC</span><b>'+number(state.npcTrades)+'</b></div><div class="analytics-summary-row"><span>Листинги</span><b>'+number(state.listings.length+1)+'</b></div><div class="analytics-cashflow-note">Денежный поток торговых операций: <b class="'+(tradeCashFlow>=0?'positive':'negative')+'">'+(tradeCashFlow>=0?'+':'')+fmt(tradeCashFlow)+'</b><small>Это сумма денежных движений по сделкам, а не расчёт инвестиционной прибыли.</small></div></section>'+
      '</div>'+
      '<div class="analytics-section-head"><div><div class="eyebrow">ИНВЕСТИЦИОННЫЙ ПОРТФЕЛЬ</div><h2>Доходность собственных проектов</h2></div><span class="analytics-count">'+tokens.length+' проектов</span></div>'+
      '<section class="card analytics-projects">'+(tokens.length?tokens.map(c=>{
        const current=c.owned*c.price,rate=passiveRatePerDay(c)*100;
        return '<div class="analytics-project-row"><span class="analytics-project-icon">'+esc(c.icon)+'</span><div class="analytics-project-info"><b>'+esc(c.name)+' <small>$'+esc(c.id)+'</small></b><span>Уровень '+c.level+' · '+number(c.owned)+' токенов</span></div><div class="analytics-project-value"><b>'+fmt(current)+'</b><small>Стоимость позиции</small></div><div class="analytics-project-rate"><b>'+rate.toFixed(2)+'%</b><small>Доходность в день</small></div><div class="analytics-project-income"><b>'+fmt(current*passiveRatePerDay(c))+'</b><small>Расчётный доход / день</small></div></div>';
      }).join(''):'<div class="analytics-empty">Собственные проекты ещё не созданы. Запусти монету, чтобы отслеживать её доходность.</div>')+'</section>'+
      '<div class="analytics-section-head"><div><div class="eyebrow">ЖУРНАЛ</div><h2>Последние финансовые события</h2></div><span class="analytics-count">'+state.transactions.length+' записей</span></div>'+
      '<section class="card analytics-transactions">'+(recent.length?recent.map(t=>{
        const amount=Number(t.amount)||0,positive=amount>=0,date=new Date(t.time);
        return '<div class="analytics-transaction"><span class="analytics-transaction-mark '+(positive?'up':'down')+'">'+(positive?'↙':'↗')+'</span><div><b>'+esc(t.type)+'</b><small>'+esc(t.detail||'—')+'</small></div><time>'+(Number.isNaN(date.getTime())?'—':date.toLocaleString('ru-RU',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}))+'</time><strong class="'+(positive?'positive':'negative')+'">'+(positive?'+':'')+fmt(amount)+'</strong></div>';
      }).join(''):'<div class="analytics-empty">Финансовые события пока отсутствуют.</div>')+'</section>';
  }

  function addEconomyEvent(title,detail,type='info') {
    state.economyEvents.unshift({title,detail,time:now(),type});
    state.economyEvents=state.economyEvents.slice(0,30);
  }
  function economyTick() {
    const stamp=now(),elapsed=Math.max(0,stamp-(state.debtUpdatedAt||stamp));
    if(state.debt>0&&elapsed>=60000) {
      const interest=state.debt*(Math.pow(1.02,elapsed/86400000)-1);
      if(interest>0.001){state.debt+=interest;state.debtUpdatedAt=stamp;}
    }
    const coins=allCoins();
    if(coins.length) {
      const orders=1+Math.floor(Math.random()*3);
      for(let i=0;i<orders;i++) {
        const coin=coins[Math.floor(Math.random()*coins.length)];
        const buy=Math.random()<(state.marketingUntil>stamp ? .68 : .5);
        const activeMarketing=state.marketingUntil>stamp;
        const strength=(.00025+Math.random()*.0012)*(1+(activeMarketing?state.marketingLevel:0)*.08);
        coin.price=Math.max(.01,coin.price*(buy?1+strength:1-strength));
        coin.change=(coin.change||0)+(buy?1:-1)*strength*100;
        coin.history.push(coin.price);if(coin.history.length>120)coin.history.shift();
        coin.volume=(coin.volume||0)+coin.price*(5+Math.random()*40);
        state.marketVolume+=coin.price*(5+Math.random()*40);
        state.npcTrades++;
      }
    }
    RIVALS.forEach(r=>{r.cash=Math.max(100,r.cash*(1+(Math.random()-.46)*.003));r.rep=Math.max(10,Math.min(100,r.rep+(Math.random()-.5)*.15));});
    if(!state.crisisUntil&&Math.random()<.0035) {
      const crises=[
        {name:'Рыночная паника',detail:'Игроки массово продают активы. Цены временно снижены.',factor:.94},
        {name:'Бум институционального спроса',detail:'Крупные фонды входят на рынок. Цены временно растут.',factor:1.07},
        {name:'Регуляторная проверка',detail:'Рынок нервничает из-за новых правил.',factor:.97}
      ];
      const crisis=crises[Math.floor(Math.random()*crises.length)];
      state.crisisName=crisis.name;state.crisisUntil=stamp+180000;
      coins.forEach(coin=>{coin.price=Math.max(.01,coin.price*crisis.factor);coin.history.push(coin.price);});
      addEconomyEvent(crisis.name,crisis.detail,crisis.factor>1?'good':'warning');
    } else if(state.crisisUntil&&stamp>=state.crisisUntil) {
      addEconomyEvent('Кризис завершён','Рынок возвращается к обычной динамике.','good');
      state.crisisUntil=0;state.crisisName='';
    }
    if(state.debt>0&&totalWealth()<Math.max(150,state.debt*.45)&&!state.bankrupt) {
      state.bankrupt=true;state.debt=0;state.debtUpdatedAt=stamp;
      state.reputation=Math.max(0,state.reputation-25);state.marketingLevel=0;state.marketingUntil=0;
      addEconomyEvent('Банкротство компании','Долговая нагрузка превысила возможности бизнеса. Долг списан, репутация снижена.','warning');
      record('Банкротство',0,'Долг списан; репутация снижена.');
    }
  }
  function economyPage() {
    const active=state.marketingUntil>now(),crisis=state.crisisUntil>now();
    const loanLimit=Math.min(1800,500+state.reputation*13);
    const campaigns=[
      {id:'local',name:'Таргетированная реклама',cost:150,reach:'Небольшой охват',days:1,boost:1},
      {id:'influencer',name:'Инфлюенсер-кампания',cost:400,reach:'Средний охват',days:2,boost:2},
      {id:'global',name:'Глобальный запуск',cost:900,reach:'Максимальный охват',days:3,boost:4}
    ];
    return pageHeader('Экономика компании','Управляй спросом, финансами и рисками')+
      '<div class="grid stats-grid">'+stat('Долг банку',fmt(state.debt),state.debt?'Процент: 2% в день':'Кредитов нет')+stat('Уровень маркетинга',state.marketingLevel,'Кампании: '+(active?'активны':'не активны'),true)+stat('Сделки NPC',number(state.npcTrades),'Автоматические ордера')+stat('Капитал после долга',fmt(totalWealth()-state.debt),'Чистая стоимость бизнеса')+'</div>'+
      (crisis?'<div class="notice" style="border-color:#b77925;background:#38250855;margin-bottom:15px">⚠️ <b>'+esc(state.crisisName)+'</b> · событие завершится через '+Math.max(1,Math.ceil((state.crisisUntil-now())/1000))+' сек.</div>':'')+
      (state.bankrupt?'<div class="notice" style="border-color:#b84b65;background:#3a122455;margin-bottom:15px">⚠️ Компания прошла через банкротство. Долг списан, но репутация и маркетинг снижены. Восстанови капитал и репутацию.</div>':'')+
      '<div class="grid split-grid"><section class="card"><h2>📣 Маркетинговые кампании</h2><p class="muted">Продвижение увеличивает активность NPC-покупателей и спрос на твои токены. Эффект ограничен по времени.</p>'+
      campaigns.map(x=>'<div class="contract-row"><div><b>'+x.name+'</b><div class="mini">'+x.reach+' · эффект '+x.days+' дн.</div></div><div style="text-align:right"><b>'+fmt(x.cost)+'</b><div><button class="button button-small" data-campaign="'+x.id+'" '+(state.cash<x.cost?'disabled':'')+'>Запустить</button></div></div></div>').join('')+
      '<div class="mini" style="margin-top:12px">Текущий уровень продвижения: '+state.marketingLevel+' · '+(active?'кампания активна':'кампания не активна')+'</div></section>'+
      '<section class="card"><h2>🏦 Банк и кредитование</h2><p class="muted">Игровой оборотный капитал. Проценты начисляются автоматически — 2% в день.</p>'+
      '<div class="contract-row"><span>Доступный кредит</span><b>'+fmt(Math.max(0,loanLimit-state.debt))+'</b></div><div class="contract-row"><span>Текущая задолженность</span><b class="'+(state.debt?'negative':'positive')+'">'+fmt(state.debt)+'</b></div>'+
      '<div class="actions"><button class="button" id="takeLoan" '+(state.debt>0||state.bankrupt?'disabled':'')+'>Получить '+fmt(loanLimit)+'</button><button class="button button-outline" id="repayLoan" '+(state.debt<=0||state.cash<=0?'disabled':'')+'>Погасить долг</button></div>'+
      '<div class="mini" style="margin-top:12px">Лимит зависит от репутации. Погашение возможно частями.</div></section></div>'+
      '<div class="section-head"><h2>🤖 Активность NPC-трейдеров</h2><span class="mini">Автоматический рынок</span></div><section class="card"><div class="grid stats-grid">'+stat('Ордера за игру',number(state.npcTrades),'Сделки NPC')+stat('Объём рынка',fmt(state.marketVolume),'Игроки и NPC')+stat('Конкурентов',RIVALS.length,'Симулируемые компании')+stat('Состояние рынка',crisis?'Нестабильно':'Обычное',crisis?state.crisisName:'Без активных событий')+'</div><div class="mini">NPC покупают и продают активы, влияя на котировки и объём торгов.</div></section>'+
      '<div class="section-head"><h2>📰 Экономические события</h2></div><section class="card">'+(state.economyEvents.length?state.economyEvents.slice(0,12).map(e=>'<div class="contract-row"><div><b class="'+(e.type==='warning'?'negative':e.type==='good'?'positive':'')+'">'+esc(e.title)+'</b><div class="mini">'+esc(e.detail)+'</div></div><span class="mini">'+new Date(e.time).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})+'</span></div>').join(''):'<div class="empty-state">Пока нет событий. Новости и кризисы появятся случайно.</div>')+'</section>';
  }

  function getInvestorOffers() {
    // WHY: offers are persisted so a page refresh cannot reroll the buyer's price.
    if(state.investorCooldown<=now()) {
      state.investorOffers=state.created.filter(coin=>coin.owned>0).map(coin=>({
        ticker:coin.id,
        quantity:Math.min(coin.owned,Math.max(50,Math.round(coin.supply*.0002))),
        price:Number((coin.price*(.94+Math.random()*.12)).toFixed(4)),
        buyer:['North Capital','Blue Peak Fund','Nova Ventures'][Math.floor(Math.random()*3)]
      })).filter(offer=>offer.quantity>0&&Number.isFinite(offer.price)&&offer.price>0);
      state.investorCooldown=now()+6*60*60*1000;
      save();
    }
    return state.investorOffers.filter(offer=>{
      const coin=coinById(offer.ticker);
      return coin&&coin.owned>0&&Number.isFinite(Number(offer.price))&&Number(offer.price)>0&&Number(offer.quantity)>0;
    });
  }
  function investorsPage() {
    const projects=state.created;
    const offers=getInvestorOffers();
    return pageHeader('Инвесторы','Предложения покупателей и развитие твоих проектов')+
      '<div class="hero"><h2>🤝 Привлекай капитал в свои проекты</h2><p>Игровые инвесторы следят за репутацией, рыночной ценой и листингами. Продажа части резерва приносит капитал компании, но уменьшает долю токенов в твоём портфеле.</p></div>'+
      '<div class="grid stats-grid">'+stat('Репутация компании',state.reputation+'/100','Растёт с развитием бизнеса',true)+stat('Собственные проекты',projects.length,'Доступны инвесторам')+stat('Рыночная стоимость',fmt(projects.reduce((s,c)=>s+c.supply*c.price,0)),'Оценка полной эмиссии')+stat('Свободный баланс',fmt(state.cash),'Капитал компании')+'</div>'+
      '<div class="section-head"><h2>Предложения инвесторов</h2></div><div class="grid coin-grid">'+(offers.length?offers.map(o=>{const coin=coinById(o.ticker);return '<article class="card coin-card"><div class="coin-big">💼</div><h3>'+esc(coin.name)+'</h3><div class="mini">Покупатель: '+esc(o.buyer)+'</div><div class="stat-value">'+number(o.quantity)+' токенов</div><div class="mini">Предложенная цена: '+fmt(o.price)+' / токен</div><div class="mini">Общая сумма: <b>'+fmt(o.price*o.quantity)+'</b></div><div class="actions"><button class="button button-small" data-investor="'+esc(o.ticker)+'">Принять предложение</button></div></article>';}).join(''):'<div class="card empty-state">'+(projects.length?'Новых предложений пока нет. Следующий раунд предложений появится через несколько часов.':'Сначала создай собственную монету. Инвесторы появятся после запуска проекта.')+'</div>')+'</div>'+
      '<div class="notice" style="margin-top:15px">Предложения — игровая механика. Они не являются реальными инвестициями или финансовыми услугами.</div>';
  }
  function governmentPage() {
    return pageHeader('Налоги и государство','Регулирование, лицензии и налоговые соглашения')+
      '<div class="grid stats-grid">'+stat('Текущая ставка',state.taxRate+'%','Налог на пассивный доход',true)+stat('Налоговый статус',state.contract?'Льготный':'Стандартный',state.contract?'Договор действует':'Нет соглашения')+stat('Налогов уплачено',fmt(state.totalTax),'За всё время')+stat('Репутация',state.reputation+'/100','Деловая репутация')+'</div>'+
      '<div class="grid split-grid"><section class="card"><h2>Государственный договор</h2><p class="muted" style="line-height:1.65">Заключи соглашение с игровым регулятором. В обмен на единоразовый платёж государство предоставляет налоговую льготу на пассивный доход твоих токенов.</p><div class="contract-row"><span>Стандартная ставка</span><b>5%</b></div><div class="contract-row"><span>Ставка по договору</span><b class="positive">2%</b></div><div class="contract-row"><span>Стоимость соглашения</span><b>300 $</b></div><div class="actions"><button class="button" id="signContract" '+(state.contract?'disabled':'')+'>'+(state.contract?'✓ Договор заключён':'Заключить договор · 300 $')+'</button></div></section>'+
      '<section class="card"><h2>Налоговый кабинет</h2><p class="muted">Налог удерживается автоматически с каждого начисления пассивного дохода.</p><div class="big-number">'+state.taxRate+'%</div><div class="notice" style="margin-top:15px">Игровая модель налогообложения. Это не юридическая или налоговая консультация и не реальные государственные договоры.</div></section></div>';
  }
  function exchangesPage() {
    return pageHeader('Другие биржи','Расширяй присутствие своих токенов на рынке')+
      '<div class="hero"><h2>🌍 Масштабируй свой проект</h2><p>Листинг на дополнительных игровых площадках повышает охват и репутацию компании. Каждая площадка имеет свою стоимость подключения.</p></div>'+
      '<div class="grid coin-grid">'+EXCHANGES.map((x,i)=>'<article class="card coin-card"><div class="coin-big">'+x.icon+'</div><h3>'+x.name+'</h3><div class="mini">'+(i===0?'Основная площадка':'Дополнительная биржа')+'</div><div class="stat-value">'+(i===0?'Бесплатно':fmt(x.fee))+'</div><div class="mini">Охват рынка: '+x.reach+'%</div><div class="actions"><button class="button button-small" data-listing="'+i+'" '+(i===0||state.listings.includes(i)?'disabled':'')+'>'+(i===0?'✓ Подключена':state.listings.includes(i)?'✓ Подключена':'Подключить')+'</button></div></article>').join('')+'</div>'+
      '<div class="section-head"><h2>Мои листинги</h2></div><section class="card">'+(state.listings.length?state.listings.map(i=>'<div class="contract-row"><span>'+EXCHANGES[i].icon+' '+EXCHANGES[i].name+'</span><b class="positive">● Активен</b></div>').join(''):'<div class="empty-state">Дополнительных листингов пока нет.</div>')+'</section>';
  }
  function leaderboard() {
    const player={name:'@'+(state.playerName||'Трейдер').replace(/\s+/g,'_'),cash:totalWealth(),coins:state.created.length,rep:state.reputation,you:true};
    const ranks=[...RIVALS,player].sort((a,b)=>b.cash-a.cash);
    return '<div class="table-wrap"><table><thead><tr><th>Место</th><th>Игрок</th><th>Проекты</th><th>Капитал</th></tr></thead><tbody>'+ranks.map((r,i)=>'<tr '+(r.you?'class="blue"':'')+'><td>#'+(i+1)+'</td><td>'+(r.you?'★ ':'')+esc(r.name)+'</td><td>'+r.coins+'</td><td><b>'+fmt(r.cash)+'</b></td></tr>').join('')+'</tbody></table></div>';
  }
  function settingsPage() {
    return pageHeader('Настройки','Профиль и сохранение игрового прогресса')+
      '<section class="card"><h2>Игровой профиль</h2><div class="field" style="margin-top:16px;max-width:420px"><label for="playerName">Имя игрока</label><input id="playerName" maxlength="20" value="'+esc(state.playerName)+'"></div><div class="actions"><button class="button" id="saveProfile">Сохранить профиль</button><button class="button button-outline" id="exportSave">Экспорт сохранения</button><label class="button button-outline" for="importSave">Импорт сохранения</label><input id="importSave" type="file" accept="application/json" hidden></div></section>'+
      '<div class="section-head"><h2>Рейтинг игроков</h2></div><section class="card">'+leaderboard()+'</section>'+
      '<div class="section-head"><h2>Игровые данные</h2></div><section class="card"><p class="muted">Прогресс сохраняется локально в браузере на этом устройстве. Для переноса на другое устройство используй экспорт и импорт сохранения.</p><button class="button button-danger" id="resetGame">Начать заново</button></section>'+
      '<div class="notice" style="margin-top:15px">CRIPTO — экономический симулятор. Все балансы, цены, налоги, инвесторы и биржи вымышлены. Игра не подключается к блокчейнам и не принимает реальные платежи.</div>';
  }

  const PAGE_RENDERERS={market:marketPage,create:createPage,portfolio:portfolioPage,analytics:analyticsPage,achievements:achievementsPage,investors:investorsPage,government:governmentPage,exchanges:exchangesPage,economy:economyPage,companies:companiesPage,p2p:p2pPage,ipo:ipoPage,leaderboard:globalLeaderboardPage,settings:settingsPage};

  function achievementsPage(){
    const level=state.traderLevel||1,xp=state.traderXp||0,currentFloor=xpForLevel(level),nextFloor=xpForLevel(level+1),levelProgress=Math.max(0,xp-currentFloor),levelNeed=Math.max(1,nextFloor-currentFloor);
    const day=new Date();const dayKey=day.getFullYear()+'-'+(day.getMonth()+1)+'-'+day.getDate();
    const vip=vipTier(),nextVip=VIP_TIERS.find(t=>t.level>level),vipAvailable=vip.reward>0&&state.vipRewardDate!==dayKey;
    if(state.dailyTaskDate!==dayKey){state.dailyTaskDate=dayKey;state.dailyTaskClaims=[];save();}
    const defs=[
      {id:'trade1',name:'Первая сделка',goal:1,value:state.transactions.filter(t=>/^(Покупка|Продажа)\b/.test(t.type||'')).length,reward:100},
      {id:'founder',name:'Основатель',goal:1,value:state.created.length,reward:250},
      {id:'capital',name:'Капиталист',goal:10000,value:totalWealth(),reward:750},
      {id:'rep',name:'Репутация',goal:50,value:state.reputation,reward:400}
    ];
    const today=new Date();today.setHours(0,0,0,0);
    const tx=state.transactions.filter(t=>(Number(t.time)||0)>=today.getTime());
    const daily=[{id:'dtrade',name:'Проведи две сделки',goal:2,value:tx.filter(t=>/^(Покупка|Продажа)\b/.test(t.type||'')).length,reward:120},{id:'dproject',name:'Развивай свой проект',goal:1,value:tx.some(t=>String(t.type).startsWith('Улучшение')||String(t.type).startsWith('Запуск'))?1:0,reward:180}];
    function list(items,isDaily){return items.map(x=>{const done=x.value>=x.goal,claimed=(isDaily?state.dailyTaskClaims:state.achievementClaims).includes(x.id);return '<article class="achievement-card"><div><b>'+x.name+'</b><p>'+number(Math.min(x.value,x.goal))+' / '+number(x.goal)+' · награда '+fmt(x.reward)+'</p><div class="achievement-progress"><i style="width:'+Math.min(100,x.value/x.goal*100)+'%"></i></div></div><button class="button button-small" data-'+(isDaily?'claim-daily':'claim-achievement')+'="'+x.id+'" '+(!done||claimed?'disabled':'')+'>'+(claimed?'Получено':done?'Забрать':'В процессе')+'</button></article>';}).join('');}
    return pageHeader('Достижения','Ежедневные задания и долгосрочные цели')+'<section class="career-level-card"><div class="career-level-top"><div><div class="eyebrow">КАРЬЕРНЫЙ ПРОФИЛЬ</div><h2>'+careerTitle(level)+'</h2><p>Уровень '+level+' · '+number(xp)+' XP накоплено</p></div><div class="career-level-badge">'+level+'</div></div><div class="career-xp-track"><i style="width:'+Math.min(100,levelProgress/levelNeed*100)+'%"></i></div><div class="career-xp-foot"><span>'+number(levelProgress)+' / '+number(levelNeed)+' XP до следующего уровня</span><b>Уровень '+(level+1)+'</b></div><div class="career-level-note">Опыт начисляется за торговые операции, запуск проектов и улучшение собственных токенов.</div></section><section class="vip-benefits-card"><div class="vip-benefits-head"><div><div class="eyebrow">ПРОГРАММА ЛОЯЛЬНОСТИ</div><h2>VIP · '+vip.label+'</h2><p>Твой статус трейдера и привилегии</p></div><span class="vip-status-pill">'+vip.name+'</span></div><div class="vip-perks-grid"><div><b>'+(vip.fee*100).toFixed(2).replace('.',',')+'%</b><small>Комиссия за сделки</small></div><div><b>'+fmt(vip.reward)+'</b><small>Ежедневный бонус</small></div></div><div class="vip-benefit-note">'+(nextVip?'Следующий статус: '+nextVip.label+' · уровень '+nextVip.level+' · комиссия '+(nextVip.fee*100).toFixed(2).replace('.',',')+'%':'Максимальный VIP-статус достигнут')+'</div>'+(vipAvailable?'<button class="button button-small" data-claim-vip>Получить ежедневный бонус · '+fmt(vip.reward)+'</button>':vip.reward>0?'<span class="vip-claimed">Ежедневный бонус уже получен</span>':'<span class="vip-claimed">Откроется на 3 уровне</span>')+'</section><h2 class="achievement-heading">Ежедневные задания</h2><section class="achievement-list">'+list(daily,true)+'</section><h2 class="achievement-heading">Карьерные достижения</h2><section class="achievement-list">'+list(defs,false)+'</section>';
  }

  function render() {
    setupNavigation();
    const view=document.getElementById('view');
    view.innerHTML=(PAGE_RENDERERS[currentPage]||marketPage)();
    const balance=document.getElementById('headerBalance');if(balance)balance.textContent=(cloudUser?'SIM · ':'')+fmt(state.cash);
    if(currentPage==='market')requestAnimationFrame(drawChart);
    lastRender=now();
  }
  function go(page) {
    if(!PAGE_RENDERERS[page])return;
    currentPage=page;render();
    document.getElementById('view').focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'smooth'});
  }

  function openTrade(side,id) {
    const coin=coinById(id);if(!coin)return;
    pendingTrade={side,id};
    document.getElementById('tradeCoinId').value=id;
    document.getElementById('tradeSide').value=side;
    document.getElementById('tradeKicker').textContent=side==='buy'?'ПОКУПКА':'ПРОДАЖА';
    document.getElementById('tradeTitle').textContent=(side==='buy'?'Купить ':'Продать ')+coin.name;
    document.getElementById('tradeDescription').textContent='Текущая ориентировочная цена: '+fmt(coin.price)+' за токен.';
    document.getElementById('tradeAmount').value='10';
    updateTradeEstimate();
    const dialog=document.getElementById('tradeModal');
    if(typeof dialog.showModal==='function')dialog.showModal();else notify('Браузер не поддерживает торговое окно.');
  }
  function updateTradeEstimate() {
    if(!pendingTrade)return;
    const coin=coinById(pendingTrade.id),amount=Number(document.getElementById('tradeAmount').value);
    const estimate=document.getElementById('tradeEstimate');
    estimate.textContent=coin&&amount>0?fmt(amount*coin.price):'—';
  }
  function executeTrade() {
    if(!pendingTrade)return;
    const coin=coinById(pendingTrade.id),amount=Number(document.getElementById('tradeAmount').value);
    if(!coin||!Number.isFinite(amount)||amount<=0){notify('Укажи корректное количество.');return}
    const gross=amount*coin.price,feeRate=vipFeeRate(),fee=gross*feeRate;
    if(pendingTrade.side==='buy') {
      const total=gross+fee;
      if(state.cash<total){notify('Недостаточно средств с учётом комиссии.');return}
      state.cash-=total;coin.owned+=amount;coin.price*=1+Math.min(.025,amount/Math.max(coin.supply,1000)*20);state.marketVolume+=gross;
      record('Покупка '+coin.id,-total,number(amount)+' токенов · комиссия '+fmt(fee));
      notify('Покупка исполнена: '+number(amount)+' '+coin.id);
    } else {
      if(coin.owned+1e-8<amount){notify('В портфеле недостаточно токенов.');return}
      const net=gross-fee;coin.owned-=amount;state.cash+=net;coin.price=Math.max(.01,coin.price*(1-Math.min(.025,amount/Math.max(coin.supply,1000)*20)));state.marketVolume+=gross;
      record('Продажа '+coin.id,net,number(amount)+' токенов · комиссия '+fmt(fee));
      notify('Продажа исполнена: '+number(amount)+' '+coin.id);
    }
    grantXP(Math.min(250,Math.max(5,Math.floor(Math.sqrt(gross)*2))),'Торговля '+coin.id+' · '+(pendingTrade.side==='buy'?'покупка':'продажа'));
    state.reputation=Math.min(100,state.reputation+.15);coin.history.push(coin.price);
    save();document.getElementById('tradeModal').close();pendingTrade=null;render();
  }

  document.addEventListener('click',async event=>{
    const button=event.target.closest('button,[data-page],label[for="importSave"]');
    if(!button)return;
    if(button.dataset.page){event.preventDefault();go(button.dataset.page);return}
    if(button.dataset.claimVip!==undefined){
      const d=new Date(),key=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(),tier=vipTier();
      if(tier.reward<=0||state.vipRewardDate===key)return;
      state.vipRewardDate=key;state.cash+=tier.reward;record('VIP-бонус',tier.reward,tier.label+' · ежедневная привилегия');save();render();notify('VIP-бонус получен: '+fmt(tier.reward));return;
    }
    if(button.dataset.claimAchievement){
      const id=button.dataset.claimAchievement;
      const trades=state.transactions.filter(t=>/^(Покупка|Продажа)\b/.test(t.type||'')).length;
      const eligible={trade1:trades>=1,founder:state.created.length>=1,capital:totalWealth()>=10000,rep:state.reputation>=50};
      const rewards={trade1:100,founder:250,capital:750,rep:400};
      if(!Object.prototype.hasOwnProperty.call(rewards,id)||!eligible[id]||state.achievementClaims.includes(id))return;
      state.achievementClaims.push(id);state.cash+=rewards[id];record('Награда за достижение',rewards[id],id);save();render();notify('Награда получена: '+fmt(rewards[id]));return;
    }
    if(button.dataset.claimDaily){
      const d=new Date();const key=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
      if(state.dailyTaskDate!==key){state.dailyTaskDate=key;state.dailyTaskClaims=[];}
      const start=new Date();start.setHours(0,0,0,0);
      const tx=state.transactions.filter(t=>(Number(t.time)||0)>=start.getTime());
      const trades=tx.filter(t=>/^(Покупка|Продажа)\b/.test(t.type||'')).length;
      const growth=tx.some(t=>String(t.type).startsWith('Улучшение')||String(t.type).startsWith('Запуск'));
      const id=button.dataset.claimDaily,eligible={dtrade:trades>=2,dproject:growth},rewards={dtrade:120,dproject:180};
      if(!Object.prototype.hasOwnProperty.call(rewards,id)||!eligible[id]||state.dailyTaskClaims.includes(id))return;
      state.dailyTaskClaims.push(id);state.cash+=rewards[id];record('Награда за задание',rewards[id],id);save();render();notify('Награда получена: '+fmt(rewards[id]));return;
    }
    if(button.dataset.marketSide){
      if(!cloudUser){notify('Войди в аккаунт для торговли на общем рынке.');return}
      const ticker=button.dataset.marketTicker,side=button.dataset.marketSide;
      const qty=Number(document.getElementById('marketQty-'+ticker)?.value);
      if(!Number.isFinite(qty)||qty<=0){notify('Укажи корректное количество.');return}
      const fingerprint=ticker+'|'+side+'|'+String(qty);
      if(!button.dataset.requestId||button.dataset.requestFingerprint!==fingerprint){
        button.dataset.requestId=crypto.randomUUID();
        button.dataset.requestFingerprint=fingerprint;
      }
      button.disabled=true;
      try{
        const {error}=await cloudClient.rpc('trade_market_asset',{p_ticker:ticker,p_side:side,p_quantity:qty,p_request_id:button.dataset.requestId});
        if(error)throw error;
        await syncOnline();
        delete button.dataset.requestId;
        delete button.dataset.requestFingerprint;
        notify(side==='buy'?'Покупка исполнена.':'Продажа исполнена.');
      }catch(e){notify(e.message||'Не удалось провести сделку. Повтори запрос, чтобы безопасно проверить его результат.');}
      finally{button.disabled=false;}
      return;
    }
    if(button.dataset.buyOrder){
      const orderId=button.dataset.buyOrder,quantity=Number(button.dataset.quantity);
      const fingerprint=orderId+'|'+String(quantity);
      // WHY: retain one request ID after a timeout so retry cannot charge the buyer twice.
      if(!button.dataset.requestId||button.dataset.requestFingerprint!==fingerprint){
        button.dataset.requestId=crypto.randomUUID();
        button.dataset.requestFingerprint=fingerprint;
      }
      button.disabled=true;
      try{
        const {error}=await cloudClient.rpc('buy_market_order',{p_order_id:orderId,p_quantity:quantity,p_request_id:button.dataset.requestId});
        if(error)throw error;
        await syncOnline();
        delete button.dataset.requestId;delete button.dataset.requestFingerprint;
        notify('Сделка исполнена.');
      }catch(e){notify(e.message||'Покупка не подтверждена. Повтори запрос безопасно.');}
      finally{button.disabled=false;}
      return;
    }
    if(button.dataset.cancelOrder){try{const {error}=await cloudClient.rpc('cancel_sell_order',{p_order_id:button.dataset.cancelOrder});if(error)throw error;await syncOnline();notify('Ордер снят.')}catch(e){notify(e.message)}return}
    if(button.dataset.buyIpo){
      const offeringId=button.dataset.buyIpo,shares=Number(button.dataset.shares);
      const fingerprint=offeringId+'|'+String(shares);
      // WHY: a repeated IPO request must resolve to the original transaction.
      if(!button.dataset.requestId||button.dataset.requestFingerprint!==fingerprint){
        button.dataset.requestId=crypto.randomUUID();
        button.dataset.requestFingerprint=fingerprint;
      }
      button.disabled=true;
      try{
        const {error}=await cloudClient.rpc('buy_ipo',{p_offering_id:offeringId,p_shares:shares,p_request_id:button.dataset.requestId});
        if(error)throw error;
        await syncOnline();
        delete button.dataset.requestId;delete button.dataset.requestFingerprint;
        notify('Акции приобретены.');
      }catch(e){notify(e.message||'Покупка IPO не подтверждена. Повтори запрос безопасно.');}
      finally{button.disabled=false;}
      return;
    }
    if(button.id==='telegramLogin'){
      button.disabled=true;
      try{await loginWithTelegram();document.getElementById('accountModal').close();}
      catch(e){notify('Ошибка входа через Telegram: '+e.message);}
      finally{button.disabled=false;}
      return;
    }
    if(button.id==='openAccount'){document.getElementById('accountModal').showModal();return}
    if(button.id==='authSwitch'){authMode=authMode==='login'?'signup':'login';const reg=authMode==='signup';document.getElementById('authTitle').textContent=reg?'Регистрация':'Вход';document.getElementById('authUsernameWrap').hidden=!reg;document.getElementById('authUsername').required=reg;document.getElementById('authSubmit').textContent=reg?'Зарегистрироваться':'Войти';document.getElementById('authSwitch').textContent=reg?'Уже есть аккаунт? Войти':'Создать аккаунт';return}
    if(button.id==='closeAccount'){document.getElementById('accountModal').close();return}
    if(button.id==='signOut'){await cloudClient.auth.signOut();document.getElementById('accountModal').close();return}
    if(button.dataset.range){selectedRange=Number(button.dataset.range);render();return}
    if(button.dataset.chartCoin){activeChartCoin=button.dataset.chartCoin;render();return}
    if(button.dataset.trade){openTrade(button.dataset.trade,button.dataset.coin);return}
    if(button.id==='confirmTrade'){event.preventDefault();executeTrade();return}
    if(button.dataset.campaign){
      const plans={local:{name:'Таргетированная реклама',cost:150,days:1,level:1},influencer:{name:'Инфлюенсер-кампания',cost:400,days:2,level:2},global:{name:'Глобальный запуск',cost:900,days:3,level:4}};
      const plan=plans[button.dataset.campaign];if(!plan)return;
      if(state.cash<plan.cost){notify('Недостаточно средств для кампании.');return}
      state.cash-=plan.cost;state.marketingLevel=Math.min(20,state.marketingLevel+plan.level);state.marketingUntil=now()+plan.days*86400000;
      state.reputation=Math.min(100,state.reputation+2);record('Маркетинг',-plan.cost,plan.name+' · '+plan.days+' дн.');
      addEconomyEvent('Запущена кампания',plan.name+' усиливает спрос NPC на '+plan.days+' дн.','good');save();render();notify('Кампания запущена. Спрос усилен.');return;
    }
    if(button.id==='takeLoan'){
      const limit=Math.min(1800,500+state.reputation*13);
      if(state.debt>0||state.bankrupt){notify('Сейчас кредит недоступен.');return}
      state.cash+=limit;state.debt=limit;state.debtUpdatedAt=now();record('Банковский кредит',limit,'Проценты: 2% в день');
      addEconomyEvent('Получен кредит','Банк выдал '+fmt(limit)+' оборотных средств.','info');save();render();notify('Кредит зачислен: '+fmt(limit));return;
    }
    if(button.id==='repayLoan'){
      const payment=Math.min(state.cash,state.debt);if(payment<=0){notify('Нет средств для погашения.');return}
      state.cash-=payment;state.debt-=payment;record('Погашение кредита',-payment,'Остаток долга '+fmt(state.debt));
      if(state.debt<.01)state.debt=0;save();render();notify('Погашено: '+fmt(payment));return;
    }
    if(button.id==='launchCoin'){
      const name=document.getElementById('coinName').value.trim(),ticker=document.getElementById('coinTicker').value.trim().toUpperCase();
      const supply=Number(document.getElementById('coinSupply').value),icon=document.getElementById('coinIcon').value;
      if(name.length<2||!/^[A-Z]{2,5}$/.test(ticker)){notify('Укажи название и тикер из 2–5 латинских букв.');return}
      if(coinById(ticker)){notify('Этот тикер уже занят.');return}
      if(cloudUser){try{const {error}=await cloudClient.rpc('create_company',{p_name:name,p_ticker:ticker,p_description:'Компания игрока CRIPTO'});if(error)throw error;await syncOnline();go('companies');notify('Компания создана на сервере. Списано 500 $.')}catch(e){notify(e.message)}return}
      if(state.cash<500){notify('Для запуска необходимо 500 $.');return}
      state.cash-=500;
      state.created.push({id:ticker,name,icon,color:'#19a9ff',price:1,supply,owned:1000,volatility:2.2,change:0,description:'Твой проект',created:true,level:1,history:seedHistory(1),volume:0});
      state.reputation=Math.min(100,state.reputation+5);
      record('Запуск '+ticker,-500,'Эмиссия '+number(supply)+' · 1 000 токенов основателю');
      grantXP(150,'Запуск собственного токена '+ticker);
      save();go('portfolio');notify('Монета '+ticker+' успешно запущена!');return;
    }
    if(button.dataset.upgrade){
      const coin=coinById(button.dataset.upgrade),cost=coin?250*coin.level:Infinity;
      if(!coin||state.cash<cost){notify('Недостаточно средств. Требуется '+fmt(cost));return}
      state.cash-=cost;coin.level++;state.reputation=Math.min(100,state.reputation+2);
      record('Улучшение '+coin.id,-cost,'Уровень '+coin.level+' · доходность '+(passiveRatePerDay(coin)*100).toFixed(2)+'% в день');
      grantXP(60,'Улучшение проекта '+coin.id);
      save();render();notify('Уровень '+coin.level+'. Доходность повышена.');return;
    }
    if(button.dataset.listing!==undefined){
      const index=Number(button.dataset.listing),exchange=EXCHANGES[index];
      if(!exchange||index===0||state.listings.includes(index))return;
      if(state.cash<exchange.fee){notify('Для листинга нужно '+fmt(exchange.fee));return}
      state.cash-=exchange.fee;state.listings.push(index);state.reputation=Math.min(100,state.reputation+5);
      record('Листинг биржи',-exchange.fee,exchange.name);
      save();render();notify('Листинг на '+exchange.name+' оформлен.');return;
    }
    if(button.id==='signContract'){
      if(state.contract)return;
      if(state.cash<300){notify('Для договора необходимо 300 $.');return}
      state.cash-=300;state.contract=true;state.taxRate=2;state.reputation=Math.min(100,state.reputation+8);
      record('Государственный договор',-300,'Налог снижен с 5% до 2%');
      save();render();notify('Договор заключён. Налоговая ставка теперь 2%.');return;
    }
    if(button.dataset.investor){
      // WHY: the accepted terms come from the saved offer, never from editable DOM attributes.
      const offer=state.investorOffers.find(item=>item.ticker===button.dataset.investor);
      const coin=offer&&coinById(offer.ticker);
      if(!offer||!coin){notify('Предложение больше недоступно.');return}
      const quantity=Number(offer.quantity),price=Number(offer.price);
      if(!Number.isFinite(quantity)||quantity<=0||!Number.isFinite(price)||price<=0){notify('Некорректные условия предложения.');return}
      const amount=Math.min(quantity,coin.owned);
      if(amount<=0){state.investorOffers=state.investorOffers.filter(item=>item.ticker!==offer.ticker);save();render();notify('Нет токенов для продажи инвестору.');return}
      const payout=amount*price;
      state.investorOffers=state.investorOffers.filter(item=>item.ticker!==offer.ticker);
      coin.owned-=amount;state.cash+=payout;state.marketVolume+=payout;
      state.reputation=Math.min(100,state.reputation+3);record('Сделка с инвестором',payout,number(amount)+' '+coin.id+' · '+fmt(price)+' за токен');
      save();render();notify('Инвестор приобрёл '+number(amount)+' токенов.');return;
    }
    if(button.id==='saveProfile'){
      const name=document.getElementById('playerName').value.trim();
      if(name.length<2){notify('Имя должно содержать минимум 2 символа.');return}
      state.playerName=name;save();render();notify('Профиль сохранён.');return;
    }
    if(button.id==='exportSave'){
      const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download='cripto-save.json';a.click();URL.revokeObjectURL(url);return;
    }
    if(button.id==='resetGame'){
      if(!window.confirm('Удалить весь игровой прогресс и начать заново?'))return;
      state=newGame();save();go('market');notify('Новая игра начата. Стартовый баланс — 2 000 $.');return;
    }
  });
  document.getElementById('authForm').addEventListener('submit',async event=>{event.preventDefault();const email=document.getElementById('authEmail').value.trim(),password=document.getElementById('authPassword').value,username=document.getElementById('authUsername').value.trim();try{const result=authMode==='signup'?await cloudClient.auth.signUp({email,password,options:{data:{username},emailRedirectTo:window.location.href}}):await cloudClient.auth.signInWithPassword({email,password});if(result.error)throw result.error;if(authMode==='signup'&&!result.data.session){notify('Проверь почту для подтверждения регистрации.');return}if(result.data.user){cloudUser=result.data.user;await syncOnline();document.getElementById('accountModal').close();}}catch(e){notify(e.message)}});
  document.addEventListener('submit',async event=>{
    if(event.target.id==='sellOrderForm'){event.preventDefault();try{const {error}=await cloudClient.rpc('place_sell_order',{p_token_id:document.getElementById('orderToken').value,p_quantity:Number(document.getElementById('orderQuantity').value),p_price:Number(document.getElementById('orderPrice').value)});if(error)throw error;await syncOnline();notify('Ордер выставлен.')}catch(e){notify(e.message)}}
    if(event.target.id==='ipoCreateForm'){event.preventDefault();try{const {error}=await cloudClient.rpc('create_ipo',{p_company_id:document.getElementById('ipoCompany').value,p_price:Number(document.getElementById('ipoPrice').value),p_shares:Number(document.getElementById('ipoShares').value)});if(error)throw error;await syncOnline();notify('IPO опубликовано.')}catch(e){notify(e.message)}}
  });
  document.addEventListener('input',event=>{if(event.target.id==='tradeAmount')updateTradeEstimate()});
  document.addEventListener('change',async event=>{
    if(event.target.id!=='importSave'||!event.target.files?.[0])return;
    try{
      const imported=JSON.parse(await event.target.files[0].text());
      if(!imported||!Array.isArray(imported.coins)||!Number.isFinite(Number(imported.cash)))throw new Error('Файл сохранения не распознан');
      localStorage.setItem(STORAGE_KEY,JSON.stringify(imported));state=loadGame();accrueOffline();go('market');notify('Сохранение импортировано.');
    }catch(error){notify(error.message||'Не удалось импортировать сохранение.')}
    event.target.value='';
  });
  document.getElementById('profileButton').addEventListener('click',()=>{if(cloudUser){document.getElementById('authGuest').hidden=true;document.getElementById('authMember').hidden=false;document.getElementById('authUsernameWrap').hidden=true;document.getElementById('authEmail').hidden=true;document.getElementById('authPassword').hidden=true;document.getElementById('authSubmit').hidden=true;document.getElementById('authSwitch').hidden=true;document.getElementById('authTitle').textContent='Твой аккаунт';document.getElementById('authMemberInfo').textContent=cloudProfile.username+' · '+fmt(cloudWallet.cash);}else{document.getElementById('authGuest').hidden=false;document.getElementById('authMember').hidden=true;document.getElementById('authEmail').hidden=false;document.getElementById('authPassword').hidden=false;document.getElementById('authSubmit').hidden=false;document.getElementById('authSwitch').hidden=false;document.getElementById('authUsernameWrap').hidden=true;authMode='login';}document.getElementById('accountModal').showModal();});
  document.getElementById('closeAccount').addEventListener('click',()=>document.getElementById('accountModal').close());
  document.getElementById('tradeModal').addEventListener('close',()=>{pendingTrade=null});
  window.addEventListener('resize',()=>{if(currentPage==='market')requestAnimationFrame(drawChart)});


  function companiesPage(){
    if(!cloudUser)return pageHeader('Компании игроков','Общая экономика CRIPTO')+'<section class="card empty-state">Войди, чтобы увидеть компании. <button class="button" id="openAccount">Войти</button></section>';
    return pageHeader('Компании игроков','Проекты общей экономики')+'<section class="card">'+(cloudCompanies.length?cloudCompanies.map(c=>'<div class="contract-row"><b>'+esc(c.name)+'</b><span>'+esc(c.ticker)+' · Репутация '+c.reputation+'</span></div>').join(''):'Пока нет компаний.')+'</section>';
  }

  function p2pPage(){
    if(!cloudUser)return pageHeader('P2P-рынок','Торговля между игроками')+'<section class="card empty-state">Войди, чтобы торговать. <button class="button" id="openAccount">Войти</button></section>';
    const owned=cloudTokens.filter(t=>Number(cloudHoldings.find(h=>h.token_id===t.id)?.amount)>0);
    return pageHeader('P2P-рынок','Прямые сделки игроков · комиссия 0,5%')+'<section class="card"><h2>Выставить ордер</h2><form id="sellOrderForm" class="field-grid"><div class="field full"><label>Токен</label><select id="orderToken">'+owned.map(t=>'<option value="'+t.id+'">'+esc(t.name)+' · '+esc(t.ticker)+'</option>').join('')+'</select></div><div class="field"><label>Количество</label><input id="orderQuantity" type="number" min="0.0001" step="0.0001" required></div><div class="field"><label>Цена за токен</label><input id="orderPrice" type="number" min="0.0001" step="0.0001" required></div><button class="button" type="submit" '+(!owned.length?'disabled':'')+'>Разместить</button></form></section><section class="card">'+(cloudOrders.length?cloudOrders.map(o=>'<div class="contract-row"><span>'+esc(o.tokens?.name||'Token')+' · '+number(o.remaining)+' шт. · '+fmt(o.price)+'</span>'+(o.seller_id===cloudUser.id?'<button class="button button-outline button-small" data-cancel-order="'+o.id+'">Снять</button>':'<button class="button button-small" data-buy-order="'+o.id+'" data-quantity="'+o.remaining+'">Купить всё</button>')+'</div>').join(''):'<div class="empty-state">Открытых ордеров пока нет.</div>')+'</section>';
  }
  function ipoPage(){
    if(!cloudUser)return pageHeader('IPO','Публичные размещения')+'<section class="card empty-state">Войди, чтобы участвовать. <button class="button" id="openAccount">Войти</button></section>';
    const mine=cloudCompanies.filter(c=>c.owner_id===cloudUser.id);
    return pageHeader('IPO','Публичное размещение акций')+'<section class="card"><h2>Открыть IPO</h2><form id="ipoCreateForm" class="field-grid"><div class="field full"><label>Компания</label><select id="ipoCompany">'+mine.map(c=>'<option value="'+c.id+'">'+esc(c.name)+'</option>').join('')+'</select></div><div class="field"><label>Цена акции</label><input id="ipoPrice" type="number" min="0.01" step="0.01" value="1"></div><div class="field"><label>Количество акций</label><input id="ipoShares" type="number" min="1" max="1000000" value="1000"></div><button class="button" type="submit" '+(!mine.length?'disabled':'')+'>Опубликовать IPO</button></form></section><section class="card">'+(cloudIpos.length?cloudIpos.map(o=>'<div class="contract-row"><span>'+esc(o.companies?.name||'Компания')+' · '+number(o.remaining_shares)+' акций · '+fmt(o.price)+'</span><button class="button button-small" data-buy-ipo="'+o.id+'" data-shares="'+o.remaining_shares+'" '+(o.companies?.owner_id===cloudUser.id?'disabled':'')+'>Купить всё</button></div>').join(''):'<div class="empty-state">Открытых IPO нет.</div>')+'</section>';
  }
  function globalLeaderboardPage(){
    if(!cloudUser)return pageHeader('Рейтинг','Топ игроков CRIPTO')+'<section class="card empty-state">Войди, чтобы увидеть рейтинг. <button class="button" id="openAccount">Войти</button></section>';
    return pageHeader('Глобальный рейтинг','Игроки по стоимости активов')+'<section class="card table-wrap"><table><thead><tr><th>Место</th><th>Игрок</th><th>Компании</th><th>Сделки</th><th>Капитал</th></tr></thead><tbody>'+cloudRanks.map((x,i)=>'<tr><td>#'+(i+1)+'</td><td>'+esc(x.username)+'</td><td>'+x.company_count+'</td><td>'+x.trade_count+'</td><td>'+fmt(x.net_worth)+'</td></tr>').join('')+'</tbody></table></section>';
  }

  // Offline income is credited from the previous saved timestamp, capped to seven days.
  accrueOffline();
  render();
  initOnline();
  setInterval(()=>{marketLoop();},TICK_MS);
  setInterval(()=>{if(currentPage==='economy')render();},15000);
  setInterval(()=>{earnPassive();if(currentPage==='portfolio'||currentPage==='analytics')render();},60000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){accrueOffline();marketLoop();render()}else save()});
  window.addEventListener('pagehide',save);
})();
