// Generate PNG apple-touch-icon + favicon + dynamic PWA manifest from a typographic
// wordmark. Design: dark rounded badge (matches app --surface) with stacked "My"
// (white, light) and "Cars" (accent blue #6c8fff, bold) + subtle underline accent.
// System font stack renders natively on every OS (Segoe UI / SF / Roboto). We
// rasterize the SVG via <canvas> so iOS, Android *and* desktop PWA installers
// (Chrome/Edge/Firefox on Linux KDE Plasma, GNOME, Windows, …) all get the same
// pixel-perfect PNG instead of a font-dependent SVG.

// ─── SAFE-AREA FALLBACK BOOTSTRAP (build 029) ─────────────────
// CSS covers 99% of cases via env(safe-area-inset-*) with a baseline inside max().
// This IIFE handles the last edge case: iOS Safari in standalone PWA mode where
// env() sometimes returns 0 even though we are actually below the Dynamic Island
// / status bar.
// Steps:
//   1) Detect standalone display-mode + iOS UA (otherwise do nothing — Android,
//      desktop and regular Safari tabs are fine).
//   2) Measure computed padding-top of a probe element with env(safe-area-inset-top,0).
//   3) If env actually returned 0, override CSS variables --sat/--sab with
//      hardcoded values matching the typical iOS status bar and home indicator.
// Thanks to the CSS variable layer (declared in :root of MyCars.html) the change
// propagates to every selector without further edits.
(function(){
  try {
    var mm = window.matchMedia && window.matchMedia('(display-mode: standalone)');
    var isStandalone = (mm && mm.matches) || window.navigator.standalone === true;
    var ua = navigator.userAgent || '';
    var isIOS = /iP(hone|ad|od)/.test(ua) ||
                // iPadOS 13+ reports itself as Mac; detect via touch capability
                (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!isStandalone || !isIOS) return;

    // Probe: an off-layout element with env(...) padding, measure computed value
    var probe = document.createElement('div');
    probe.style.cssText =
      'position:fixed;left:-9999px;top:0;width:1px;height:1px;' +
      'padding-top:env(safe-area-inset-top,0px);' +
      'padding-bottom:env(safe-area-inset-bottom,0px);' +
      'visibility:hidden;pointer-events:none';
    // document.body may be missing if the script runs in <head>; fall back to documentElement
    (document.body || document.documentElement).appendChild(probe);
    var cs = window.getComputedStyle(probe);
    var top = parseFloat(cs.paddingTop) || 0;
    var bot = parseFloat(cs.paddingBottom) || 0;
    probe.parentNode.removeChild(probe);

    if (top === 0 && bot === 0) {
      // env() is not working but we are in iOS PWA — set hardcoded typical values.
      // 47px = iOS status bar + Dynamic Island buffer (safe upper bound for every
      // iPhone from X to 17 Pro Max), 34px = home indicator (uniform since iPhone X).
      // Landscape safe insets are not reliably needed (baseline fallback in max()
      // suffices — DI in landscape takes ~59px on the left, but topbar padding-left
      // 22px + landscape width usually cover it).
      document.documentElement.style.setProperty('--sat', '47px');
      document.documentElement.style.setProperty('--sab', '34px');
      document.documentElement.classList.add('safe-area-fallback');
    }
  } catch (e) {
    // Never break bootstrap due to safe-area detection.
    // Without the fallback the app still works thanks to the CSS max() layer.
  }
})();

(function(){
  var svg =
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'>"+
      "<rect width='512' height='512' rx='96' fill='#0f1018'/>"+
      "<text x='256' y='240' text-anchor='middle' "+
            "font-family='system-ui,-apple-system,Roboto,Helvetica,Arial,sans-serif' "+
            "font-size='170' font-weight='400' fill='#ffffff' letter-spacing='-4'>My</text>"+
      "<text x='256' y='410' text-anchor='middle' "+
            "font-family='system-ui,-apple-system,Roboto,Helvetica,Arial,sans-serif' "+
            "font-size='170' font-weight='800' fill='#6c8fff' letter-spacing='-6'>Cars</text>"+
      "<rect x='176' y='440' width='160' height='8' rx='4' fill='#6c8fff' opacity='0.45'/>"+
    "</svg>";

  var url = 'data:image/svg+xml;utf8,'+encodeURIComponent(svg);

  // Rasterize the wordmark SVG to a PNG data URL at the given size.
  function rasterize(size, cb){
    var img = new Image();
    img.onload = function(){
      var c=document.createElement('canvas'); c.width=c.height=size;
      var ctx=c.getContext('2d');
      ctx.drawImage(img,0,0,size,size);
      try { cb(c.toDataURL('image/png')); }
      catch(e){ cb(null); } // canvas tainted — fall back to SVG via static manifest
    };
    img.onerror = function(){ cb(null); };
    img.src = url;
  }

  // 1) 180×180 PNG for iOS apple-touch-icon + favicon
  rasterize(180, function(png180){
    var href = png180 || url;
    var l=document.getElementById('ati'); if(l) l.href=href;
    // Force favicon cache bust: remove old link, insert fresh one
    var f=document.getElementById('fav');
    if(f) f.parentNode.removeChild(f);
    var nf=document.createElement('link');
    nf.rel='icon'; nf.type=(png180?'image/png':'image/svg+xml'); nf.href=href;
    document.head.appendChild(nf);
  });

  // 2) 512×512 PNG for desktop PWA install (Linux KDE/GNOME, Windows, macOS, …).
  //    Build an in-memory manifest pointing to the rasterized PNG and swap the
  //    <link rel="manifest"> href to a blob URL. The static manifest.json on disk
  //    stays as a fallback for browsers that don't re-read the manifest.
  rasterize(512, function(png512){
    if(!png512) return; // canvas tainted — keep static SVG manifest
    try {
      var manifest = {
        name: 'MyCars — Evidence vozidel',
        short_name: 'MyCars',
        description: 'Offline vehicle maintenance and expense tracker',
        start_url: './MyCars.html',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#07080d',
        theme_color: '#0f1018',
        lang: 'cs',
        categories: ['utilities','productivity'],
        icons: [
          { src: png512, sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: png512, sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: png512, sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ],
        shortcuts: [
          { name:'Přehled vozů',   short_name:'Fleet',     description:'Zobrazit přehled všech vozidel', url:'./MyCars.html#fleet' },
          { name:'Nové tankování', short_name:'Tankování', description:'Přidat záznam tankování',         url:'./MyCars.html#fuel'  }
        ]
      };
      var blob = new Blob([JSON.stringify(manifest)], {type:'application/manifest+json'});
      var blobUrl = URL.createObjectURL(blob);
      var ml = document.querySelector('link[rel="manifest"]');
      if(ml) ml.href = blobUrl;
    } catch(e){ /* keep static manifest */ }
  });
})();

// ─── TRUSTED TYPES BOOTSTRAP ─────────────────────────────────
// CSP `require-trusted-types-for 'script'` forbids assigning plain strings to
// DOM sinks (innerHTML, outerHTML, insertAdjacentHTML, document.write, eval,
// Function ctor, setTimeout("code",…) etc.). The only sink this app actually
// uses is innerHTML.
//
// Instead of rewriting ~58 call sites we register a single named policy
// `mycars-html` (whitelisted in CSP via `trusted-types mycars-html`) and
// wrap the `Element.prototype.innerHTML` setter so plain strings pass
// transparently through the policy → producing a `TrustedHTML` which the IDL
// setter accepts.
//
// SECURITY MODEL:
//  - We treat our own template literals as trusted (we author them).
//  - User data interpolated into them MUST go through `esc()` — this is a
//    long-standing code convention and TT does not change it.
//  - TT benefit: external code (browser extensions, devtools-injected payloads,
//    a hypothetical future supply-chain compromise) cannot create its own
//    policy (CSP whitelist contains only `mycars-html`) nor bypass our
//    setter, so it cannot inject HTML into the DOM. Plus a loud console error
//    if anyone writes a new DOM sink without TT in the future.
(function(){
  // Browser without TT support (Safari ≤17 etc.) — `require-trusted-types-for`
  // is ignored and innerHTML works normally. Do nothing.
  if (typeof window.trustedTypes === 'undefined' || !window.trustedTypes.createPolicy) return;

  var policy;
  try {
    policy = window.trustedTypes.createPolicy('mycars-html', {
      // Identity: stringify + tag as TrustedHTML. Call sites already escape
      // user data via `esc()`, so no sanitizer is needed at this level.
      createHTML: function(s){ return String(s); },
      // Identity: stringify + tag as TrustedScriptURL. Only used by the SW
      // registration below with a hard-coded same-origin path.
      createScriptURL: function(s){ return String(s); }
    });
  } catch (e) {
    // CSP rejected the policy (e.g. misconfigured). Without a policy every
    // innerHTML assignment would throw TypeError under enforcement and the
    // app would fail to render — better to run without the shim and surface
    // the problem in the console on the first sink.
    console.warn('MyCars: Trusted Types policy could not be created:', e);
    return;
  }
  // Expose so a few well-known call sites (SW register) can produce
  // TrustedScriptURL. The policy is not enumerable/configurable so it cannot
  // be replaced by third-party code at runtime.
  Object.defineProperty(window, '__mycarsTT', { value: policy });

  // Wrap the `Element.prototype.innerHTML` setter: pre-convert the string to
  // TrustedHTML, then invoke the original IDL setter. TT enforcement sees
  // TrustedHTML and lets it through. `instanceof TrustedHTML` expects an
  // already-wrapped TrustedHTML (avoids double wrapping). null/undefined →
  // empty string (compatible with default behaviour).
  var desc = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
  if (!desc || !desc.set) return;
  var origSet = desc.set;
  var TT = window.TrustedHTML;
  Object.defineProperty(Element.prototype, 'innerHTML', {
    configurable: true,
    enumerable: desc.enumerable,
    get: desc.get,
    set: function(value){
      if (TT && value instanceof TT) {
        origSet.call(this, value);
      } else {
        origSet.call(this, policy.createHTML(value == null ? '' : String(value)));
      }
    }
  });
})();

// ─── FUEL TYPES ──────────────────────────────────────────────
const FUEL_TYPES = {
  petrol: [
    {id:'p95',   cs:'Natural 95',    en:'Regular 95'},
    {id:'p95p',  cs:'Natural 95+',   en:'Premium 95+'},
    {id:'p98',   cs:'Natural 98',    en:'Super 98'},
    {id:'p100',  cs:'Natural 100',   en:'Super 100'},
  ],
  diesel: [
    {id:'d',    cs:'Diesel',            en:'Diesel'},
    {id:'dp',   cs:'Diesel Premium',    en:'Diesel Premium'},
  ],
  lpg:      [{id:'lpg', cs:'LPG',       en:'LPG'}],
  electric: [{id:'elec',cs:'Elektřina', en:'Electric (kWh)'}],
  hybrid:   [{id:'p95', cs:'Natural 95',en:'Regular 95'},{id:'elec',cs:'Elektřina',en:'Electric'}],
  phev:     [{id:'p95', cs:'Natural 95',en:'Regular 95'},{id:'elec',cs:'Elektřina',en:'Electric'}],
};

function getFuelOptions(carId) {
  const car = getCar(carId);
  const ft = car?.fuelType || 'petrol';
  const base = ft === 'hybrid' || ft === 'phev' ? [...(FUEL_TYPES.petrol), ...(FUEL_TYPES.electric)]
    : FUEL_TYPES[ft] || FUEL_TYPES.petrol;
  return base;
}

// ─── STATE ───────────────────────────────────────────────────
let state = {
  lang:'cs', currentPage:'fleet', currentCarId:null,
  editingRecordId:null, editingCarId:null, editingFuelId:null,
  editReturnPage:'fleet', openSection:'basic', wizardStep:1,
  sortField:'date', sortDir:-1, fuelSortField:'date', fuelSortDir:-1,
  filterCat:'', search:'', fuelSearch:'', carSearch:'',
  page:1, fuelPage:1, pageSize:25,
  selectedRecordId:null,
  selectedColor:'#e8c547',
  settings:{ tireReminders:true, theme:'dark', notificationsEnabled:false },
  analyticsCarId:null,  // null = all active | '__all__' = all incl. inactive | carId = single car
  analyticsTab:'overview', // 'overview' | 'compare'
  remindersCarId:null,   // null = all active | carId = single car
  editingJobId:null,
  // Diary (v3.16) — chronological event feed
  diaryCarId:null,       // null = all active | '__all__' = all incl. archive | carId = single car
  diarySearch:'',
  diaryCats:[],          // clickable record-category filter (empty = all)
  cars:[], records:[], reminders:[], fuels:[], jobs:[],
  dataUpdatedAt:null     // ISO timestamp of last content change (set by saveData on real changes)
};

const CATEGORIES = {
  cs:['Nákup vozidla','Administrativa','Provozní náplně','Servis a opravy','Pneumatiky a kola','Vybavení a vzhled'],
  en:['Vehicle purchase','Administration','Fluids & consumables','Service & repairs','Tyres & wheels','Equipment & appearance']
};
const CAT_COLORS = {
  'Nákup vozidla':       '#f59e0b', 'Vehicle purchase':          '#f59e0b',
  'Administrativa':      '#6366f1', 'Administration':             '#6366f1',
  'Provozní náplně':     '#22c55e', 'Fluids & consumables':       '#22c55e',
  'Servis a opravy':     '#ef4444', 'Service & repairs':          '#ef4444',
  'Pneumatiky a kola':   '#8b5cf6', 'Tyres & wheels':             '#8b5cf6',
  'Vybavení a vzhled':   '#3b82f6', 'Equipment & appearance':     '#3b82f6',
};

const FUEL_TYPE_LABELS = {
  petrol:{cs:'Benzín',en:'Petrol'}, diesel:{cs:'Diesel',en:'Diesel'}, lpg:{cs:'LPG',en:'LPG'},
  electric:{cs:'Elektro',en:'Electric'}, hybrid:{cs:'Hybrid',en:'Hybrid'}, phev:{cs:'PHEV',en:'PHEV'}
};

// ─── CAR STATUS / CLASSIFICATION (v3.15) ─────────────────────────────────
// Array order = sort order (driving → suspended → archive).
const CAR_STATUSES = ['operational','storage','in_restoration','for_sale','sold','decommissioned'];
const CAR_CLASSIFICATIONS = ['standard','youngtimer','historic','veteran'];

// Normalises the legacy active/inactive boolean to the new 6-state model + fills classification.
function migrateCar(c){
  if(!c||typeof c!=='object') return c;
  if(c.status==='active') c.status='operational';
  else if(c.status==='inactive') c.status='storage';
  if(!CAR_STATUSES.includes(c.status)) c.status='operational';
  if(!CAR_CLASSIFICATIONS.includes(c.classification)) c.classification='standard';
  return c;
}
// "Archived" = vehicles the user no longer owns / does not operate.
function isCarArchived(c){ return c?.status==='decommissioned' || c?.status==='sold'; }
function isCarSuspended(c){ return c?.status==='storage' || c?.status==='in_restoration'; }
function isCarServiceable(c){ return !isCarArchived(c); }
function isCarDriving(c){ return c?.status==='operational' || c?.status==='for_sale'; }
function carStatusLabel(s){ return t('car_status_'+(CAR_STATUSES.includes(s)?s:'operational')); }
function carClassificationLabel(cl){ return t('car_class_'+(CAR_CLASSIFICATIONS.includes(cl)?cl:'standard')); }

const T = {
  cs:{
    dashboard:'Přehled',records:'Záznamy',analytics:'Analytika',reminders:'Připomínky',fuel:'Tankování',
    total_spent:'Celkové výdaje',total_records:'Počet záznamů',cost_per_km:'Cena za km',current_odo:'Aktuální km',km_this_year:'Letos ujeto',
    recent:'Poslední záznamy',no_car:'Vyberte vozidlo',no_records:'Žádné záznamy',
    new_record:'Nový záznam',edit_record:'Upravit záznam',
    date:'Datum',odo:'Tachometr',desc:'Popis',cat:'Kategorie',qty:'Množství',unit_price:'Jedn. cena',
    total_price:'Celkem',note:'Poznámka',save:'Uložit',cancel:'Zrušit',car:'Vozidlo',
    spending_by_cat:'Výdaje podle kategorie',monthly_spending:'Měsíční výdaje',
    reminders_title:'Připomínky a termíny',stk_expires:'STK vyprší',insurance_expires:'POV vyprší',
    emission_expires:'Emise vyprší',
    oil_due:'Výměna oleje za',km_left:'km',overdue:'PROŠLÉ',due_soon:'BRZY',ok:'V pořádku',
    no_reminders:'Žádné připomínky',export_ok:'Data exportována',import_ok:'Data importována',
    confirm_delete:'Opravdu smazat tento záznam?',confirm_delete_car:'Opravdu smazat toto vozidlo a všechny jeho záznamy?',
    required_field:'Povinné pole',all_cats:'Všechny kategorie',search_placeholder:'Hledat...',
    add_reminder:'Přidat připomínku',days:'dní',
    fuel_log:'Deník tankování',liters:'Litry',price_per_liter:'Průměrná cena/l',full_tank:'Plná nádrž',
    consumption:'Spotřeba',avg_consumption:'Průměrná spotřeba',total_fueled:'Celkem natankováno',
    total_fuel_cost:'Celkem za palivo',fuel_type:'Typ paliva',
    active:'Aktivní',inactive:'Neaktivní',
    // Stavy vozidla (6)
    car_status_label:'Stav',
    car_status_placeholder:'— Vyberte —',
    car_status_operational:'V provozu',
    car_status_storage:'V depozitu',
    car_status_in_restoration:'V renovaci',
    car_status_for_sale:'Na prodej',
    car_status_sold:'Prodáno',
    car_status_decommissioned:'Vyřazené',
    // Klasifikace vozidla (4)
    car_class_label:'Klasifikace',
    car_class_standard:'Běžné',
    car_class_youngtimer:'Youngtimer',
    car_class_historic:'Historické (HV)',
    car_class_veteran:'Veterán',
    // Prodej
    sale_price:'Požadovaná cena',
    sale_ad_url:'URL inzerátu',
    // Archiv ve Fleetu / Switcheru
    vehicle_archive:'Archiv',
    active_vehicles:'Aktivní vozidla',
    no_archived_vehicles:'Žádná vyřazená vozidla',
    // Reminders
    reminders_suspended_section:'Pozastavené (auto v depozitu nebo renovaci)',
    historic_hint:'Historické vozidlo: STK ve 2-letém intervalu, POV není povinné.',
    stk:'STK',emission:'Emise',pov:'POV',insurance:'Pojištění',
    // Notifications
    notifications:'Notifikace',
    notif_card_title:'Notifikace připomínek',
    notif_card_desc:'Aplikace upozorní na blížící se a prošlé připomínky. Funguje pouze pokud máte MyCars otevřené v prohlížeči nebo nainstalované jako PWA. Každá připomínka je notifikována max. 1× denně.',
    notif_unsupported:'Tento prohlížeč notifikace nepodporuje',
    notif_blocked:'Notifikace zablokovány v prohlížeči',
    notif_grant_hint:'Povolte notifikace v nastavení stránky (zámek vedle URL).',
    notif_granted_toast:'Notifikace povoleny',
    notif_denied_toast:'Notifikace zamítnuty',
    notify_me_label:'Upozornit notifikací',
    notify_on:'Upozorňovat',
    notify_off:'Neupozorňovat',
    notify_indicator_title:'Notifikace u této připomínky zapnutá',
    notif_test:'Otestovat notifikaci',
    notif_test_body:'Vše funguje. Tato zpráva je jen test.',
    // Service / Jobs
    service:'Servis', service_title:'Plánovaný servis',
    new_job:'Naplánovat servis', edit_job:'Upravit zakázku',
    shop:'Servis / dílna', start_date:'Začátek', end_date:'Konec',
    tasks:'Úkony', add_task:'Přidat úkon',
    estimated_cost:'Odhadovaná cena',
    job_status_planned:'Naplánováno', job_status_in_progress:'V servisu',
    job_status_done:'Hotovo', job_status_cancelled:'Zrušeno',
    job_section_current:'Aktuálně v servisu', job_section_planned:'Naplánováno',
    job_section_done:'Dokončeno', job_section_cancelled:'Zrušeno',
    no_jobs:'Žádné naplánované servisní záznamy',
    mark_in_progress:'Auto je v servisu', mark_done:'Hotovo → záznam',
    job_in_service_badge:'V servisu', job_planned_badge:'Plán. servis',
    confirm_delete_job:'Opravdu smazat tuto zakázku?',
    job_saved:'Zakázka uložena', job_converted:'Převedeno na záznam',
    // Diary
    diary:'Deník',
    diary_title:'Deník událostí',
    diary_no_events:'Žádné události',
    diary_no_events_hint:'Zkus uvolnit filtry nebo přidat záznamy.',
    diary_type_record:'Záznamy',
    diary_type_fuel:'Tankování',
    diary_type_job:'Zakázky',
    diary_type_lifecycle:'Pořízení / vyřazení',
    diary_filter_types:'Typy událostí',
    diary_event_acquired:'Vozidlo pořízeno',
    diary_event_decommissioned:'Vozidlo vyřazeno',
    diary_event_sold:'Vozidlo prodáno',
    diary_event_job_created:'Naplánován servis',
    diary_event_job_done:'Dokončen servis',
    diary_event_job_cancelled:'Zrušen servis',
    diary_event_fuel:'Tankování',
    diary_event_record:'Záznam',
    diary_count:'událostí',
    diary_show_all:'Zobrazit vše',
  },
  en:{
    dashboard:'Dashboard',records:'Records',analytics:'Analytics',reminders:'Reminders',fuel:'Fuel log',
    total_spent:'Total spent',total_records:'Total records',cost_per_km:'Cost per km',current_odo:'Odometer',km_this_year:'This year',
    recent:'Recent records',no_car:'Select a vehicle',no_records:'No records yet',
    new_record:'New record',edit_record:'Edit record',
    date:'Date',odo:'Odometer',desc:'Description',cat:'Category',qty:'Qty',unit_price:'Unit price',
    total_price:'Total',note:'Note',save:'Save',cancel:'Cancel',car:'Vehicle',
    spending_by_cat:'Spending by category',monthly_spending:'Monthly spending',
    reminders_title:'Reminders & deadlines',stk_expires:'STK expires',insurance_expires:'Insurance expires',
    emission_expires:'Emission check expires',
    oil_due:'Oil change in',km_left:'km',overdue:'OVERDUE',due_soon:'DUE SOON',ok:'OK',
    no_reminders:'No reminders',export_ok:'Data exported',import_ok:'Data imported',
    confirm_delete:'Really delete this record?',confirm_delete_car:'Really delete this vehicle and all its records?',
    required_field:'Required field',all_cats:'All categories',search_placeholder:'Search...',
    add_reminder:'Add reminder',days:'days',
    fuel_log:'Fuel log',liters:'Litres',price_per_liter:'Avg price/l',full_tank:'Full tank',
    consumption:'Consumption',avg_consumption:'Avg. consumption',total_fueled:'Total fuelled',
    total_fuel_cost:'Total fuel cost',fuel_type:'Fuel type',
    active:'Active',inactive:'Inactive',
    // Vehicle statuses (6)
    car_status_label:'Status',
    car_status_placeholder:'— Select —',
    car_status_operational:'Operational',
    car_status_storage:'In storage',
    car_status_in_restoration:'In restoration',
    car_status_for_sale:'For sale',
    car_status_sold:'Sold',
    car_status_decommissioned:'Decommissioned',
    // Vehicle classifications (4)
    car_class_label:'Classification',
    car_class_standard:'Standard',
    car_class_youngtimer:'Youngtimer',
    car_class_historic:'Historic (HV)',
    car_class_veteran:'Veteran',
    // Sale
    sale_price:'Asking price',
    sale_ad_url:'Listing URL',
    // Archive in Fleet / Switcher
    vehicle_archive:'Archive',
    active_vehicles:'Active vehicles',
    no_archived_vehicles:'No decommissioned vehicles',
    // Reminders
    reminders_suspended_section:'Suspended (storage or restoration)',
    historic_hint:'Historic vehicle: MOT every 2 years, liability insurance optional.',
    stk:'STK',emission:'Emissions',pov:'Liability ins.',insurance:'Insurance',
    // Notifications
    notifications:'Notifications',
    notif_card_title:'Reminder notifications',
    notif_card_desc:'The app will notify you about upcoming or overdue reminders. Works only while MyCars is open in your browser or installed as a PWA. Each reminder is notified at most once per day.',
    notif_unsupported:'This browser does not support notifications',
    notif_blocked:'Notifications blocked in browser settings',
    notif_grant_hint:'Allow notifications in the site settings (lock icon next to the URL).',
    notif_granted_toast:'Notifications enabled',
    notif_denied_toast:'Notifications denied',
    notify_me_label:'Notify me',
    notify_on:'Notify',
    notify_off:'Do not notify',
    notify_indicator_title:'Notifications on for this reminder',
    notif_test:'Test notification',
    notif_test_body:'It works. This is just a test message.',
    // Service / Jobs
    service:'Service', service_title:'Planned service',
    new_job:'Schedule service', edit_job:'Edit work order',
    shop:'Shop / mechanic', start_date:'Start', end_date:'End',
    tasks:'Tasks', add_task:'Add task',
    estimated_cost:'Estimated cost',
    job_status_planned:'Planned', job_status_in_progress:'At shop',
    job_status_done:'Done', job_status_cancelled:'Cancelled',
    job_section_current:'Currently at shop', job_section_planned:'Scheduled',
    job_section_done:'Completed', job_section_cancelled:'Cancelled',
    no_jobs:'No scheduled service jobs',
    mark_in_progress:'Car is at shop', mark_done:'Done → record',
    job_in_service_badge:'At shop', job_planned_badge:'Scheduled',
    confirm_delete_job:'Really delete this work order?',
    job_saved:'Work order saved', job_converted:'Converted to record',
    // Diary
    diary:'Diary',
    diary_title:'Event diary',
    diary_no_events:'No events',
    diary_no_events_hint:'Try relaxing filters or adding records.',
    diary_type_record:'Records',
    diary_type_fuel:'Fuelling',
    diary_type_job:'Work orders',
    diary_type_lifecycle:'Acquired / decommissioned',
    diary_filter_types:'Event types',
    diary_event_acquired:'Vehicle acquired',
    diary_event_decommissioned:'Vehicle decommissioned',
    diary_event_sold:'Vehicle sold',
    diary_event_job_created:'Service scheduled',
    diary_event_job_done:'Service completed',
    diary_event_job_cancelled:'Service cancelled',
    diary_event_fuel:'Fuelling',
    diary_event_record:'Record',
    diary_count:'events',
    diary_show_all:'Show all',
  }
};

function t(k){return T[state.lang][k]||k}
function fmtMoney(v){return new Intl.NumberFormat('cs-CZ',{style:'currency',currency:'CZK',minimumFractionDigits:2}).format(v||0)}
function fmtDate(d){
  if(!d)return'';
  const dt=new Date(d+'T12:00:00');
  // cs-CZ locale adds spaces around dots — we remove them: "5. 9. 2024" → "5.9.2024"
  return dt.toLocaleDateString('cs-CZ').replace(/\s/g,'');
}


// ─── DATE TRIPLE INPUT HELPERS ───────────────────────────────
// Write an ISO date (YYYY-MM-DD) into the triple of inputs identified by prefix.
function setDateTriple(prefix, iso){
  const m=iso?iso.match(/^(\d{4})-(\d{2})-(\d{2})$/):null;
  const dEl=document.getElementById(prefix+'-d');
  const mEl=document.getElementById(prefix+'-m');
  const yEl=document.getElementById(prefix+'-y');
  if(!dEl||!mEl||!yEl) return; // triple not in DOM (e.g. wizard step without this field)
  dEl.value=m?parseInt(m[3]):'';
  mEl.value=m?parseInt(m[2]):'';
  yEl.value=m?m[1]:'';
}
// Read the triple of inputs and return an ISO date or ''.
function getDateTriple(prefix){
  const dEl=document.getElementById(prefix+'-d');
  const mEl=document.getElementById(prefix+'-m');
  const yEl=document.getElementById(prefix+'-y');
  if(!dEl||!mEl||!yEl)return'';
  const d=dEl.value;
  const m=mEl.value;
  const y=yEl.value;
  if(!d&&!m&&!y)return'';
  if(!d||!m||!y)return null; // incomplete
  const iso=`${y.padStart(4,'0')}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  return _vDate(iso);
}

// ── DATEPICKER LOGIC ─────────────────────────────────────────
function setupDatePickers() {
  const iconSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>`;

  document.querySelectorAll('.date-triple').forEach(wrap => {
    // Prevent double init
    if (wrap.querySelector('.date-picker-btn')) return;

    // Create hidden native input
    const picker = document.createElement('input');
    picker.type = 'date';
    picker.style.cssText = 'position:absolute;visibility:hidden;width:0;height:0;top:0;left:0;opacity:0;pointer-events:none;';
    picker.tabIndex = -1;

    // Create trigger button
    const btn = document.createElement('button');
    btn.className = 'date-picker-btn';
    btn.type = 'button';
    btn.innerHTML = iconSvg;
    btn.tabIndex = -1; // skip tab nav
    btn.title = state.lang === 'cs' ? 'Vybrat datum' : 'Pick date';

    wrap.appendChild(picker);
    wrap.appendChild(btn);

    // Button click -> open picker
    btn.onclick = (e) => {
      e.preventDefault();
      // Sync picker with current inputs before opening
      const prefix = wrap.id.replace('-wrap', '');
      const currentIso = getDateTriple(prefix);
      // If valid date, set it. If empty/invalid, default to today
      const today = new Date().toISOString().slice(0, 10);
      try {
        picker.value = currentIso || today;
      } catch (err) {
        picker.value = today;
      }

      // Position hidden input so native calendar opens ABOVE the trigger.
      // Browser opens calendar below the input by default, so we place the
      // hidden input ~300px above the trigger — calendar then lands just above it.
      const rect = wrap.getBoundingClientRect();
      const calH = 310; // approx native calendar height (px)
      const top = rect.top >= calH
        ? rect.top - calH          // enough room above → calendar appears above trigger
        : rect.bottom;             // too close to top → fall back to below
      picker.style.cssText = `position:fixed;top:${top}px;left:${rect.left}px;`
        + `width:${rect.width}px;height:0;opacity:0;pointer-events:none;z-index:9999;`;

      // Open native picker
      try {
        if (picker.showPicker) picker.showPicker();
        else picker.click();
      } catch (e) {
        picker.click();
      }
    };

    // Picker change -> update inputs
    picker.oninput = () => { // oninput fires immediately on selection in some browsers
      if (picker.value) {
        const prefix = wrap.id.replace('-wrap', '');
        setDateTriple(prefix, picker.value);
      }
    };
    picker.onchange = picker.oninput; // fallback
  });
}

// Auto-focus: after two digits in day → jump to month, then to year.
// Guarded via data attribute — listener attached only once per element.
function initDateTripleNav(prefix){
  const dEl=document.getElementById(prefix+'-d');
  const mEl=document.getElementById(prefix+'-m');
  const yEl=document.getElementById(prefix+'-y');
  if(!dEl||!mEl||!yEl) return;
  if(dEl.dataset.navInit) return; // already initialised
  dEl.dataset.navInit='1';
  mEl.dataset.navInit='1';
  // inputmode: numeric keyboard on mobile (no +/– arrows unlike type=number)
  [dEl,mEl,yEl].forEach(el=>el.setAttribute('inputmode','numeric'));
  dEl.addEventListener('input',()=>{if(dEl.value.length>=2)mEl.focus();});
  mEl.addEventListener('input',()=>{if(mEl.value.length>=2)yEl.focus();});
}


function fmtNum(n,dec=0){return new Intl.NumberFormat('cs-CZ',{minimumFractionDigits:dec,maximumFractionDigits:dec}).format(n||0)}
// uid: cryptographically secure with a fallback for older browsers.
function uid(){
  try{
    if(typeof crypto!=='undefined' && crypto.randomUUID) return 'u_'+crypto.randomUUID().replace(/-/g,'');
    if(typeof crypto!=='undefined' && crypto.getRandomValues){
      const a=new Uint8Array(12);crypto.getRandomValues(a);
      return 'u_'+Array.from(a,b=>b.toString(16).padStart(2,'0')).join('');
    }
  }catch(e){}
  return '_'+Math.random().toString(36).substr(2,9)+Date.now().toString(36);
}
// esc: HTML-escape user data when interpolating into innerHTML / attributes.
// Returns an empty string for null/undefined; stringifies everything else.
const _ESC_MAP={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','`':'&#96;','=':'&#61;'};
function esc(s){return s==null?'':String(s).replace(/[&<>"'`=]/g,c=>_ESC_MAP[c]);}

// ─── MINI MARKDOWN (vehicle notes) ───────────────────────────
// Deliberately small subset: # headings (1–3), **bold** / __bold__, *italic* /
// _italic_, ~~strike~~, `code`, [text](url), bare http(s) links, - / * / +
// bullet lists, 1. numbered lists, --- rule, paragraphs (single newline = <br>).
// SECURITY: every piece of user text goes through esc() BEFORE any tag is
// added; link targets are whitelisted to http(s): and mailto: only. The output
// is therefore safe to assign to innerHTML (Trusted Types policy is identity).
function _mdEmph(s){ // s is already escaped
  return s
    .replace(/\*\*\*(\S(?:.*?\S)?)\*\*\*/g,'<strong><em>$1</em></strong>')
    .replace(/\*\*(\S(?:.*?\S)?)\*\*/g,'<strong>$1</strong>')
    .replace(/(^|[^\w])__(\S(?:.*?\S)?)__(?=[^\w]|$)/g,'$1<strong>$2</strong>')
    .replace(/\*(\S(?:.*?\S)?)\*/g,'<em>$1</em>')
    .replace(/(^|[^\w])_(\S(?:.*?\S)?)_(?=[^\w]|$)/g,'$1<em>$2</em>')
    .replace(/~~(\S(?:.*?\S)?)~~/g,'<del>$1</del>');
}
function _mdLinks(s){ // s is raw text (no code spans)
  const re=/\[([^\]\n]+)\]\(([^)\s]+)\)|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/g;
  let out='', last=0, m;
  while((m=re.exec(s))){
    out+=_mdEmph(esc(s.slice(last,m.index)));
    const url=m[2]||m[3];
    if(/^(https?:\/\/|mailto:)/i.test(url)){
      const label=m[1]!=null?_mdEmph(esc(m[1])):esc(url);
      out+=`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    } else {
      out+=_mdEmph(esc(m[0]));
    }
    last=re.lastIndex;
  }
  return out+_mdEmph(esc(s.slice(last)));
}
function _mdInline(s){
  return s.split(/(`[^`\n]+`)/).map((p,i)=>
    i%2 ? `<code>${esc(p.slice(1,-1))}</code>` : _mdLinks(p)
  ).join('');
}
function renderMarkdown(src){
  const lines=String(src==null?'':src).replace(/\r\n?/g,'\n').split('\n');
  const out=[]; let para=[], list=null;
  const flushPara=()=>{ if(para.length){ out.push('<p>'+para.map(_mdInline).join('<br>')+'</p>'); para=[]; } };
  const flushList=()=>{ if(list){ out.push(`<${list.tag}>`+list.items.map(x=>'<li>'+_mdInline(x)+'</li>').join('')+`</${list.tag}>`); list=null; } };
  for(const line of lines){
    let m;
    if(!line.trim()){ flushPara(); flushList(); continue; }
    if(/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)){ flushPara(); flushList(); out.push('<hr>'); continue; }
    if((m=line.match(/^\s*(#{1,3})\s+(.*?)\s*#*\s*$/))){
      flushPara(); flushList();
      const lvl=m[1].length+2; // # → h3, ## → h4, ### → h5
      out.push(`<h${lvl}>${_mdInline(m[2])}</h${lvl}>`); continue;
    }
    const ul=line.match(/^\s*[-*+]\s+(.*)$/), ol=line.match(/^\s*\d{1,3}[.)]\s+(.*)$/);
    if(ul||ol){
      const tag=ul?'ul':'ol';
      flushPara();
      if(list&&list.tag!==tag) flushList();
      if(!list) list={tag,items:[]};
      list.items.push((ul||ol)[1]); continue;
    }
    if(list){ // continuation line of the last list item
      if(/^\s+/.test(line)){ list.items[list.items.length-1]+=' '+line.trim(); continue; }
      flushList();
    }
    para.push(line.trim());
  }
  flushPara(); flushList();
  return out.join('');
}
// safeId: validates a string safe to use inside onclick="fn('${id}')" (no quotes/slashes/HTML chars).
// Returns an empty string if the id is not safe — callers must handle the fallback.
function safeId(id){return /^[A-Za-z0-9_\-]{1,64}$/.test(id||'') ? id : '';}

// ── Car color dot helper ──────────────────────────────────────
// Colors that need a ring instead of a glow (dark / low-contrast on dark background).
const DOT_RING_COLORS = new Set(['#7a5230','#c8956a','#e8e4d8','#2a2a2a','#aaaaaa','#888','#aaa']);
// Returns true if the hex color is too dark on a dark background (luminance < ~31%).
function _isColorDark(hex){
  const h=(hex||'').replace('#','').toLowerCase();
  if(!/^[0-9a-f]{3,6}$/.test(h)) return false;
  const f=h.length===3?h.split('').map(x=>x+x).join(''):h;
  const r=parseInt(f.slice(0,2),16),g=parseInt(f.slice(2,4),16),b=parseInt(f.slice(4,6),16);
  return (r*299+g*587+b*114)/1000 < 80;
}
function carDotClass(color){
  const c=(color||'#888').toLowerCase();
  return DOT_RING_COLORS.has(c)||_isColorDark(c)
    ? 'car-color-dot-ring' : 'car-color-dot-glow';
}
// cssClass = element class (fleet-card-dot / csw-dot / car-header-dot / car-dot)
function carDotHtml(color, cssClass){
  const c = color||'#888';
  const variant = carDotClass(c);
  // --dot-color CSS variable enables the glow to inherit the dot color without inline JS
  return `<span class="${cssClass} ${variant}" style="background:${c};--dot-color:${c}"></span>`;
}

function getCar(id){return state.cars.find(c=>c.id===id)}
function getCarRecords(carId){return state.records.filter(r=>r.carId===carId)}
function getCarFuels(carId){return state.fuels.filter(f=>f.carId===carId)}
// Shared helper — full-tank consumption method (used both in fuel log and analytics).
// Segments shorter than MIN_SEGMENT_KM or with a value > MAX_CONSUMPTION are skipped
// as bad data (duplicate entry, wrong odometer, etc.).
const _MIN_SEG_KM = 5;       // minimum segment length in km
const _MAX_CONS   = 40;      // sanity cap l/100km — above this it is almost certainly a data-entry error
function calcConsumptions(carId){
  const allFuels=getCarFuels(carId);
  // Only full tanks with a valid odometer > 0
  const fullFuels=[...allFuels].filter(f=>f.fullTank&&f.odo>0).sort((a,b)=>a.odo-b.odo);
  const result=[];
  for(let i=1;i<fullFuels.length;i++){
    const kmDiff=fullFuels[i].odo-fullFuels[i-1].odo;
    if(kmDiff<_MIN_SEG_KM) continue; // segment too short → skip
    const liters=allFuels.filter(f=>f.odo>fullFuels[i-1].odo&&f.odo<=fullFuels[i].odo)
                         .reduce((s,f)=>s+(f.liters||0),0);
    if(liters<=0) continue;
    const val=liters/kmDiff*100;
    if(val>_MAX_CONS) continue; // implausibly high value → data error, skip
    result.push({odo:fullFuels[i].odo,val,liters,kmDiff});
  }
  return result;
}
function weightedConsumption(segments){
  let liters=0;
  let km=0;
  for(const segment of segments){
    liters+=segment.liters;
    km+=segment.kmDiff;
  }
  return km>0?liters/km*100:0;
}
function avgConsumptionVal(carId){
  return weightedConsumption(calcConsumptions(carId));
}
function getMaxOdo(carId){
  const recs=getCarRecords(carId); const fuels=getCarFuels(carId);
  const all=[...(getCar(carId)?[getCar(carId).startOdo||0]:[]),...recs.map(r=>r.odo||0),...fuels.map(f=>f.odo||0)];
  return all.length?Math.max(...all):0;
}
function getTotalCost(carId){return getCarRecords(carId).reduce((s,r)=>s+(r.qty||1)*(r.price||0),0)}
function getTotalFuelCost(carId){return getCarFuels(carId).reduce((s,f)=>s+(f.cost||0),0)}
function getTotalLiters(carId){return getCarFuels(carId).reduce((s,f)=>s+(f.liters||0),0)}
function getServiceCost(carId){return getCarRecords(carId).filter(r=>r.cat!=='Nákup vozidla').reduce((s,r)=>s+(r.qty||1)*(r.price||0),0)}
function getPurchaseCost(carId){return getCarRecords(carId).filter(r=>r.cat==='Nákup vozidla').reduce((s,r)=>s+(r.qty||1)*(r.price||0),0)}
function getKmDriven(carId){const car=getCar(carId);return car?getMaxOdo(carId)-(car.startOdo||0):0}
function getKmThisYear(carId){
  const car=getCar(carId);if(!car) return 0;
  const year=new Date().getFullYear().toString();
  const allWithOdo=[
    ...getCarRecords(carId).filter(r=>r.date&&(r.odo||0)>0).map(r=>({date:r.date,odo:r.odo})),
    ...getCarFuels(carId).filter(f=>f.date&&(f.odo||0)>0).map(f=>({date:f.date,odo:f.odo})),
  ];
  const inYear=allWithOdo.filter(x=>x.date.startsWith(year)).map(x=>x.odo);
  if(!inYear.length) return 0;
  const maxInYear=Math.max(...inYear);
  const before=allWithOdo.filter(x=>x.date<year+'-01-01').map(x=>x.odo);
  const startOdo=before.length?Math.max(...before):(car.startOdo||0);
  return Math.max(0,maxInYear-startOdo);
}
function getCostPerKm(carId){
  const km=getKmDriven(carId);
  if(km<=0) return 0;
  return (getServiceCost(carId)+getTotalFuelCost(carId))/km;
}
function getFuelCostPerKm(carId){
  const km=getKmDriven(carId);
  if(km<=0) return 0;
  return getTotalFuelCost(carId)/km;
}
function getAvgPricePerLiter(carId){
  const liters=getTotalLiters(carId);
  if(liters<=0) return 0;
  return getTotalFuelCost(carId)/liters;
}

function getCatDisplay(cat){
  const li=CATEGORIES.cs.indexOf(cat); const en=CATEGORIES.en.indexOf(cat);
  if(state.lang==='cs'){if(li>=0)return cat; if(en>=0)return CATEGORIES.cs[en]; return cat;}
  else{if(en>=0)return cat; if(li>=0)return CATEGORIES.en[li]; return cat;}
}
function normalizeCat(cat){const i=CATEGORIES.en.indexOf(cat);return i>=0?CATEGORIES.cs[i]:cat}

// Map legacy / CSV categories to the current canonical set.
function mapCatToNew(cat){
  if(!cat) return 'Servis a opravy';
  const v = cat.trim().toLowerCase();
  // Vehicle purchase
  if(v.includes('nákup') || v.includes('vehicle purchase') || v.includes('purchase')) return 'Nákup vozidla';
  // Administration
  if(['pojištění','insurance','pov','stk','mot','inspection','poplatky','fees',
      'přepis','evidenč','pokuta','fine','administrative','administrativa'].some(k=>v.includes(k))) return 'Administrativa';
  // Fluids & consumables
  if(['olej','oil','chladič','coolant','ostřikovač','washer','brzdová kapalina','brake fluid',
      'náplň','fluid','provozní'].some(k=>v.includes(k))) return 'Provozní náplně';
  // Tyres & wheels
  if(['pneumatik','tyre','tire','kol','wheel','disk','přezutí','vyvážení','geometrie','alignment'].some(k=>v.includes(k))) return 'Pneumatiky a kola';
  // Equipment & appearance
  if(['vybavení','equipment','koberec','carpet','roletka','autokosmetika','lak','paint',
      'interiér','interior','doplněk','accessory','karoserie','bodywork'].some(k=>v.includes(k))) return 'Vybavení a vzhled';
  // Service & repairs — everything else
  return 'Servis a opravy';
}

function fuelTypeLabel(id){
  for(const group of Object.values(FUEL_TYPES)){
    const f=group.find(x=>x.id===id);
    if(f)return state.lang==='cs'?f.cs:f.en;
  }
  return id;
}

// ─── DATA ────────────────────────────────────────────────────
// Safe JSON parsing with protection against prototype pollution and
// caps on string/array size (DoS mitigation).
const MAX_STR_LEN=4000;
const MAX_ARR_LEN=50000;
const FORBIDDEN_KEYS={'__proto__':1,'constructor':1,'prototype':1};
function safeJsonParse(text){
  if(typeof text!=='string') return null;
  if(text.length>20*1024*1024) throw new Error('Input too large');
  return JSON.parse(text,(k,v)=>{
    if(FORBIDDEN_KEYS[k]) return undefined;
    if(typeof v==='string'&&v.length>MAX_STR_LEN) return v.slice(0,MAX_STR_LEN);
    return v;
  });
}

// ─── IMPORT VALIDATION HELPERS ───────────────────────────────
// Strict type validators for the trust boundary (loading from localStorage +
// JSON import). Goal: a broken or malicious backup must not
//   • insert `javascript:` / `data:` URLs into <a href> (XSS via user click),
//   • break the `style="..."` attribute with an unescaped value (CSS injection in carDotHtml),
//   • inject HTML via fields that are rendered raw (e.g. tyres width/aspect),
//   • bring NaN / Infinity / non-numeric strings into calculations (km, consumption, prices),
//   • push invalid data into `<input type=date>` and monthly aggregations.
// Each validator returns a sanitized value or null (caller supplies fallback).
const _ISO_DATE_RE  = /^\d{4}-\d{2}-\d{2}$/;
const _TIME_RE      = /^([01]\d|2[0-3]):[0-5]\d$/;
const _HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const _SPEED_RE     = /^[A-Za-z]{1,4}$/;
function _vNum(v){
  if(typeof v==='number') return Number.isFinite(v)?v:null;
  if(typeof v==='string'){ const t=v.trim(); if(!t) return null; const n=Number(t); return Number.isFinite(n)?n:null; }
  return null;
}
function _vInt(v,min,max){
  const n=_vNum(v); if(n===null) return null;
  const i=Math.trunc(n);
  if(min!=null&&i<min) return null;
  if(max!=null&&i>max) return null;
  return i;
}
function _vBool(v){ return typeof v==='boolean'?v:null; }
function _vStr(v,max){
  if(typeof v!=='string') return null;
  const t=v.trim(); if(!t) return null;
  return t.length>max ? t.slice(0,max) : t;
}
function _vDate(v){
  if(typeof v!=='string'||!_ISO_DATE_RE.test(v)) return null;
  const d=new Date(v+'T00:00:00Z');
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10)===v ? v : null;
}
// _vTime: HH:MM (24h, 00:00–23:59). Optional value → null. Rendered raw in the
// reminder card; the regex rejects any input outside the strict form.
function _vTime(v){
  if(typeof v!=='string'||!_TIME_RE.test(v)) return null;
  return v;
}
// _vIsoTimestamp: stored as a `Date.toISOString()` result (UTC). Used for
// `reminder.lastNotifiedAt` (anti-spam). Input outside valid Date → null.
function _vIsoTimestamp(v){
  if(typeof v!=='string'||v.length>40) return null;
  const d=new Date(v);
  return isNaN(d.getTime()) ? null : d.toISOString();
}
function _vColor(v){
  return (typeof v==='string'&&_HEX_COLOR_RE.test(v)) ? v.toLowerCase() : null;
}
// _vUrl: only http(s) schemes are allowed. The URL constructor rejects every
// bad value including `javascript:`/`data:`/`vbscript:`/`file:` (not http(s)).
// The 2048-char limit is the de-facto browser maximum for <a href>.
function _vUrl(v){
  if(typeof v!=='string'||!v||v.length>2048) return null;
  try {
    const u=new URL(v.trim());
    return (u.protocol==='http:'||u.protocol==='https:') ? u.href : null;
  } catch(_) { return null; }
}
function _vEnum(v,allowed){
  return (typeof v==='string'&&allowed.indexOf(v)>=0) ? v : null;
}
function _vAxle(a){
  if(!a||typeof a!=='object'||Array.isArray(a)) return null;
  const speed=_vStr(a.speed,4);
  return {
    width:  _vInt(a.width,  0, 999),
    aspect: _vInt(a.aspect, 0, 200),
    rim:    _vInt(a.rim,    0, 50),
    load:   _vInt(a.load,   0, 999),
    speed:  (speed&&_SPEED_RE.test(speed)) ? speed : null,
    plow:   _vNum(a.plow),
    phigh:  _vNum(a.phigh),
  };
}
function _vTyreSet(s){
  if(!s||typeof s!=='object'||Array.isArray(s)) return null;
  return {
    same:  !!s.same,
    front: _vAxle(s.front) || _vAxle(s),   // tolerant to legacy flat axle shape
    rear:  _vAxle(s.rear),
  };
}
function _vTyres(t){
  if(!t||typeof t!=='object'||Array.isArray(t)) return null;
  // Legacy format: width/aspect directly on root — keep the same structure.
  if(t.width!==undefined||t.aspect!==undefined) return _vAxle(t);
  const out={};
  if(t.summer)    out.summer    = _vTyreSet(t.summer);
  if(t.winter)    out.winter    = _vTyreSet(t.winter);
  if(t.allseason) out.allseason = _vTyreSet(t.allseason);
  return Object.keys(out).length ? out : null;
}
const _FUEL_TYPE_KEYS = Object.keys(FUEL_TYPES);
// _vCar: validates a single vehicle. Together with `migrateCar`
// (status/classification) it covers every field the app renders or uses in
// calculations. Fields not covered here (e.g. future new properties) remain
// untouched — `out.cars` in sanitizeImported is a shallow copy without a
// key whitelist.
function _vCar(c){
  // strings — length caps (safeJsonParse already capped, this just normalises the type)
  c.make        = _vStr(c.make, MAX_STR_LEN) || '';
  c.model       = _vStr(c.model, MAX_STR_LEN) || '';
  c.name        = _vStr(c.name, MAX_STR_LEN) || '';
  c.plate       = _vStr(c.plate, 32) || '';
  c.vin         = _vStr(c.vin, 32) || '';
  c.note        = _vStr(c.note, MAX_STR_LEN) || '';
  c.oilType     = _vStr(c.oilType, 64);
  c.coolantType = _vStr(c.coolantType, 64);
  // numbers
  c.year                = _vInt(c.year, 1900, 2200);
  c.startOdo            = _vInt(c.startOdo, 0, 99999999);
  c.oilInterval         = _vInt(c.oilInterval, 0, 9999999);
  c.oilLastKm           = _vInt(c.oilLastKm, 0, 99999999);
  c.oilWarn             = _vInt(c.oilWarn, 0, 9999999);
  c.gearboxOilInterval  = _vInt(c.gearboxOilInterval, 0, 9999999);
  c.gearboxOilLastKm    = _vInt(c.gearboxOilLastKm, 0, 99999999);
  c.gearboxOilWarn      = _vInt(c.gearboxOilWarn, 0, 9999999);
  c.xferOilInterval     = _vInt(c.xferOilInterval, 0, 9999999);
  c.xferOilLastKm       = _vInt(c.xferOilLastKm, 0, 99999999);
  c.xferOilWarn         = _vInt(c.xferOilWarn, 0, 9999999);
  c.stkWarn             = _vInt(c.stkWarn, 0, 3650);
  c.emissionWarn        = _vInt(c.emissionWarn, 0, 3650);
  c.povWarn             = _vInt(c.povWarn, 0, 3650);
  c.insuranceWarn       = _vInt(c.insuranceWarn, 0, 3650);
  c.assistWarn          = _vInt(c.assistWarn, 0, 3650);
  c.vignetteWarn        = _vInt(c.vignetteWarn, 0, 3650);
  c.salePrice           = _vNum(c.salePrice);
  // dates (ISO YYYY-MM-DD)
  c.stk             = _vDate(c.stk);
  c.emission        = _vDate(c.emission);
  c.pov             = _vDate(c.pov);
  c.insurance       = _vDate(c.insurance);
  c.acquired        = _vDate(c.acquired);
  c.decommissioned  = _vDate(c.decommissioned);
  c.assist          = _vDate(c.assist);
  c.vignette        = _vDate(c.vignette);
  // enums and structured values
  c.fuelType        = _vEnum(c.fuelType, _FUEL_TYPE_KEYS);
  c.color           = _vColor(c.color);     // safe for `style="background:${color}"` interpolation in carDotHtml
  c.saleAdUrl       = _vUrl(c.saleAdUrl);   // rejects javascript:/data:/vbscript: schemes
  // booleans
  c.tyreAllSeason   = _vBool(c.tyreAllSeason) ?? false;
  c.hasAutomatic    = _vBool(c.hasAutomatic)  ?? false;
  c.has4x4          = _vBool(c.has4x4)        ?? false;
  // tyres (nested) — width/aspect/rim/load render raw in tyreAxleSummary
  c.tyres           = _vTyres(c.tyres);
  return c;
}
function _vRecord(r){
  r.carId = _vStr(r.carId, 64);
  r.date  = _vDate(r.date);
  r.odo   = _vInt(r.odo, 0, 99999999);
  r.desc  = _vStr(r.desc, MAX_STR_LEN) || '';
  r.cat   = _vStr(r.cat, 100) || '';   // free text (escaped via esc() in the renderer)
  r.qty   = _vNum(r.qty);
  r.price = _vNum(r.price);
  r.note  = _vStr(r.note, MAX_STR_LEN) || '';
  return r;
}
function _vFuel(f){
  f.carId      = _vStr(f.carId, 64);
  f.date       = _vDate(f.date);
  f.odo        = _vInt(f.odo, 0, 99999999);
  f.liters     = _vNum(f.liters);
  f.cost       = _vNum(f.cost);
  f.fuelTypeId = _vStr(f.fuelTypeId, 32);
  f.fullTank   = _vBool(f.fullTank) ?? false;
  f.note       = _vStr(f.note, MAX_STR_LEN) || '';
  return f;
}
function _vReminder(rm){
  rm.carId    = _vStr(rm.carId, 64);
  rm.name     = _vStr(rm.name, 200) || '';
  rm.type     = _vEnum(rm.type, ['date','km']) || 'date';
  rm.date     = _vDate(rm.date);
  rm.time     = _vTime(rm.time);
  rm.interval = _vInt(rm.interval, 0, 99999999);
  rm.lastDone = _vInt(rm.lastDone, 0, 99999999);
  rm.warnAt   = _vInt(rm.warnAt, 0, 9999999);
  // notify defaults to true (existing reminders without the field = notify)
  rm.notify   = _vBool(rm.notify) ?? true;
  rm.lastNotifiedAt = _vIsoTimestamp(rm.lastNotifiedAt);
  return rm;
}

function sanitizeImported(d){
  if(!d||typeof d!=='object') return {cars:[],records:[],fuels:[],reminders:[],jobs:[]};
  const out={
    cars:Array.isArray(d.cars)?d.cars.slice(0,MAX_ARR_LEN):[],
    records:Array.isArray(d.records)?d.records.slice(0,MAX_ARR_LEN):[],
    fuels:Array.isArray(d.fuels)?d.fuels.slice(0,MAX_ARR_LEN):[],
    reminders:Array.isArray(d.reminders)?d.reminders.slice(0,MAX_ARR_LEN):[],
    jobs:Array.isArray(d.jobs)?d.jobs.slice(0,MAX_ARR_LEN):[],
  };
  // Drop entries that are not plain objects or have invalid id
  const isObj=o=>o&&typeof o==='object'&&!Array.isArray(o);
  const validId=id=>typeof id==='string'&&/^[A-Za-z0-9_\-]{1,64}$/.test(id);
  const fixId=o=>{ if(!validId(o.id)) o.id=uid(); return o; };
  out.cars=out.cars.filter(isObj).map(fixId).map(migrateCar).map(_vCar);
  out.records=out.records.filter(isObj).map(fixId).map(_vRecord);
  out.fuels=out.fuels.filter(isObj).map(fixId).map(_vFuel);
  out.reminders=out.reminders.filter(isObj).map(fixId).map(_vReminder);
  // Jobs: sanitize tasks (nested array) + type every other field.
  out.jobs=out.jobs.filter(isObj).map(j=>{
    fixId(j);
    j.carId   = _vStr(j.carId, 64);
    j.shop    = _vStr(j.shop, 200) || '';
    j.dateFrom= _vDate(j.dateFrom);
    j.dateTo  = _vDate(j.dateTo);
    j.estCost = _vNum(j.estCost);
    j.note    = _vStr(j.note, MAX_STR_LEN) || '';
    j.tasks=Array.isArray(j.tasks)?j.tasks.filter(isObj).slice(0,200).map(tk=>({
      text: _vStr(tk.text, MAX_STR_LEN) || '',
      done: _vBool(tk.done) ?? false
    })):[];
    j.status = _vEnum(j.status, ['planned','in_progress','done','cancelled']) || 'planned';
    return j;
  });
  // settings — whitelist of known fields + type check (foreign keys are dropped).
  if(isObj(d.settings)){
    const s={};
    if(typeof d.settings.tireReminders==='boolean') s.tireReminders=d.settings.tireReminders;
    if(d.settings.theme==='dark'||d.settings.theme==='bright'||d.settings.theme==='glass') s.theme=d.settings.theme;
    if(typeof d.settings.notificationsEnabled==='boolean') s.notificationsEnabled=d.settings.notificationsEnabled;
    if(Object.keys(s).length) out.settings=s;
  }
  // lang — only accept a known value
  if(d.lang==='cs'||d.lang==='en') out.lang=d.lang;
  return out;
}
function loadData(){
  try{
    const d=localStorage.getItem('mycars_v3');
    if(d){
      const rawObj=safeJsonParse(d);
      const p=sanitizeImported(rawObj);
      state.cars=p.cars;state.records=p.records;state.reminders=p.reminders;state.fuels=p.fuels;
      state.jobs=p.jobs||[];
      if(p.settings)Object.assign(state.settings,p.settings);
      if(p.lang)state.lang=p.lang;
      // Metadata outside sanitizeImported (per-device, does not propagate in export).
      if(rawObj&&typeof rawObj.dataUpdatedAt==='string') state.dataUpdatedAt=rawObj.dataUpdatedAt;
    }
    if(state.cars.length)state.currentCarId=state.cars[0].id;
  }catch(e){console.warn('Failed to load data',e);}
  // Baseline for detecting content changes in saveData().
  _prevContentSig=_contentSig();
  // Apply saved theme
  applyTheme();
}
// Content signature (cars/records/fuels/reminders/jobs) — used by saveData()
// to distinguish real user-data changes from settings/language toggles.
let _prevContentSig=null;
function _contentSig(){
  try{return JSON.stringify({c:state.cars,r:state.records,f:state.fuels,rm:state.reminders,j:state.jobs});}
  catch{return '';}
}
function saveData(){
  try{
    // Detect a real change of user records — the timestamp only updates when
    // content differs from the last loaded/saved version (not on mere theme,
    // language or notification-toggle changes).
    const sig=_contentSig();
    if(_prevContentSig!==null && sig!==_prevContentSig){
      state.dataUpdatedAt=new Date().toISOString();
    }
    _prevContentSig=sig;
    localStorage.setItem('mycars_v3',JSON.stringify({cars:state.cars,records:state.records,reminders:state.reminders,fuels:state.fuels,jobs:state.jobs,settings:state.settings,lang:state.lang,savedAt:new Date().toISOString(),dataUpdatedAt:state.dataUpdatedAt||null}));
    // Async write to synced folder (fire-and-forget)
    if(_sync.enabled) _sync.writeFile();
    return true;
  }catch(e){
    // QuotaExceededError or another storage error — must not crash the app.
    console.error('saveData failed:',e);
    const cs=state.lang==='cs';
    const isQuota=e&&(e.name==='QuotaExceededError'||e.code===22||e.code===1014);
    showToast(isQuota
      ?(cs?'Úložiště je plné — exportujte data a smažte staré záznamy':'Storage full — export data and delete old records')
      :(cs?'Chyba ukládání dat':'Data save failed'),
      'error');
    return false;
  }
}

// Returns the estimated localStorage usage for the current key — synchronous (fast) variant.
// (Used bytes = length × 2 because localStorage is internally UTF-16.)
function getStorageUsageSync(){
  try{
    const raw=localStorage.getItem('mycars_v3')||'';
    const used=raw.length*2; // approx bytes
    const limit=5*1024*1024; // typical browser limit of 5 MB
    return {used,limit,pct:Math.min(100,used/limit*100)};
  }catch{return {used:0,limit:5*1024*1024,pct:0};}
}

// ─── LANG ────────────────────────────────────────────────────
function applyTheme(){
  const t = state.settings.theme || 'dark';
  document.documentElement.classList.toggle('theme-bright', t === 'bright');
  document.documentElement.classList.toggle('theme-glass',  t === 'glass');
  // Update meta theme-color for browser chrome
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta) meta.content = t === 'bright' ? '#ffffff' : t === 'glass' ? '#0d0a1e' : '#0f1018';
}

function setTheme(t){
  state.settings.theme=t;
  saveData();
  applyTheme();
  renderPage(); // refresh toggle UI in settings
}

function setLang(l){
  state.lang=l;
  saveData();
  document.getElementById('sidebar-subtitle').textContent=l==='cs'?'Evidence vozidel':'Vehicle tracker';
  document.title=l==='cs'?'MyCars — Evidence vozidel':'MyCars — Vehicle tracker';
  document.querySelectorAll('[data-cs]').forEach(el=>{
    const val=el.getAttribute('data-'+l);
    if(val) el.textContent=val;
  });
  document.querySelectorAll('[data-title-cs]').forEach(el=>{
    const val=el.getAttribute('data-title-'+l);
    if(val) el.title=val;
  });
  const stSel=document.getElementById('c-status');
  if(stSel){
    // Only translate the option labels; keep the current value.
    [...stSel.options].forEach(o=>{
      if(o.value === '') o.textContent = t('car_status_placeholder');
      else o.textContent = t('car_status_'+o.value)||o.value;
    });
  }
  const clSel=document.getElementById('c-classification');
  if(clSel){
    [...clSel.options].forEach(o=>{ o.textContent = t('car_class_'+o.value)||o.value; });
  }
  const lbl=document.getElementById('c-status-label');
  if(lbl) lbl.textContent=l==='cs'?'Stav':'Status';
  const lbl2=document.getElementById('c-class-label');
  if(lbl2) lbl2.textContent=l==='cs'?'Klasifikace':'Classification';
  renderAll();
}

// ─── RENDER ──────────────────────────────────────────────────
function renderAll(){
  // Sync nav highlight with current page
  document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));
  document.getElementById('nav-'+state.currentPage)?.classList.add('active');
  renderCarSwitcher();
  renderPage();
}

function renderCarsList(){
  const el=document.getElementById('cars-list');
  // Order: operational → for_sale → storage → in_restoration → decommissioned; then alphabetical.
  const rank = c => CAR_STATUSES.indexOf(c.status||'operational');
  const sorted=[...state.cars].sort((a,b)=>{
    const ra=rank(a), rb=rank(b);
    if(ra!==rb) return ra-rb;
    return `${a.make||''} ${a.model||''}`.localeCompare(`${b.make||''} ${b.model||''}`,'cs');
  });
  el.innerHTML=sorted.map(car=>{
    const sid=safeId(car.id);
    const dimCls = (isCarArchived(car)||isCarSuspended(car)) ? 'inactive-car' : '';
    return `
    <div class="car-item ${car.id===state.currentCarId?'active':''} ${dimCls}" data-action="selectCar" data-id="${sid}">
      ${carDotHtml(car.color, 'car-dot')}
      <span class="car-name">${esc(car.make||'')} ${esc(car.model||car.name||'')}
        <small>${car.plate?esc(car.plate)+' · ':''} ${fmtNum(getMaxOdo(car.id))} km</small>
      </span>
      <button class="row-btn" data-action="openCarEdit" data-id="${sid}" data-stop-propagation="1" title="${state.lang==='cs'?'Upravit vozidlo':'Edit vehicle'}"><span class="edit-icon">✏</span></button>
    </div>`;
  }).join('')||`<div style="padding:8px 10px;color:var(--text3);font-size:.78rem;">${esc(t('no_car'))}</div>`;
}

function selectCar(id){
  state.currentCarId=id;
  state.analyticsCarId=id; // default analytics scope to the picked car
  state.page=1;state.fuelPage=1;
  state.filterCat='';state.search='';state.fuelSearch='';
  closeSidebarOnMobile();
  if(state.currentPage==='fleet') showPage('dashboard');
  else renderAll();
}

function toggleSidebar(){
  const sb=document.getElementById('sidebar');
  const ov=document.getElementById('sidebar-overlay');
  const isOpen=sb.classList.toggle('open');
  ov.classList.toggle('active', isOpen);
}
function closeSidebarOnMobile(){
  if(window.innerWidth<=768){
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-overlay').classList.remove('active');
  }
}

// ─── MOBILE SEARCH OVERLAY ───────────────────────────────────
function toggleSearchOverlay(){
  const overlay = document.getElementById('search-overlay');
  const btn     = document.getElementById('search-toggle');
  const input   = document.getElementById('search-overlay-input');
  const isOpen  = overlay.classList.toggle('open');
  btn.classList.toggle('active', isOpen);
  if(isOpen){
    // Sync current search value from desktop input
    const desktopVal = document.getElementById('topbar-search').value;
    input.value = desktopVal;
    setTimeout(()=>input.focus(), 50);
  } else {
    // Clear search when overlay closes
    clearSearchOverlay();
  }
}

function clearSearchOverlay(){
  const overlay = document.getElementById('search-overlay');
  const btn     = document.getElementById('search-toggle');
  const input   = document.getElementById('search-overlay-input');
  overlay.classList.remove('open');
  btn.classList.remove('active');
  input.value = '';
  // Also clear the desktop input and reset search
  document.getElementById('topbar-search').value = '';
  handleGlobalSearch('');
}

function syncDesktopSearch(val){
  // Keep desktop input in sync so state is consistent
  document.getElementById('topbar-search').value = val;
}

// Close search overlay on Escape key
document.addEventListener('keydown', e => {
  if(e.key === 'Escape'){
    const overlay = document.getElementById('search-overlay');
    if(overlay && overlay.classList.contains('open')) clearSearchOverlay();
  }
});


// ─── CAR SWITCHER DROPDOWN ───────────────────────────────────
function renderCarSwitcher(){
  const bar=document.getElementById('car-switcher');
  if(!bar) return;
  const page=state.currentPage;
  const hideOn=['fleet','settings','vehicle-edit','vehicle-wizard'];
  if(hideOn.includes(page)){bar.style.display='none';return;}

  const cs=state.lang==='cs';
  const sort=(arr)=>arr.sort((a,b)=>`${a.make} ${a.model}`.localeCompare(`${b.make} ${b.model}`,'cs'));
  const activeCars=sort(state.cars.filter(c=>!isCarArchived(c)));
  const archivedCars=sort(state.cars.filter(c=>isCarArchived(c)));

  const isCtx=['analytics','reminders','diary'].includes(page);
  const ctxVal=page==='analytics'?state.analyticsCarId
              :page==='reminders'?state.remindersCarId
              :state.diaryCarId;
  const selFn=page==='analytics'?'selectAnalyticsCar'
             :page==='reminders'?'selectRemindersCar'
             :'selectDiaryCar';

  // Min cars to show on regular pages
  if(!isCtx && state.cars.filter(c=>!isCarArchived(c)).length<2){
    bar.style.display='none';return;
  }
  if(!state.cars.length){bar.style.display='none';return;}

  bar.style.display='block';

  // Trigger label
  let tDot,tName,tPlate='';
  if(isCtx){
    if(!ctxVal){
      tDot='var(--accent)'; tName=cs?`Všechna v provozu (${activeCars.length})`:`All in service (${activeCars.length})`;
    } else if(ctxVal==='__all__'){
      tDot='var(--text2)'; tName=cs?`Všechna vč. archivu (${state.cars.length})`:`All incl. archive (${state.cars.length})`;
    } else {
      const c=getCar(ctxVal); tDot=c?.color||'#888'; tName=`${c?.make||''} ${c?.model||''}`.trim(); tPlate=c?.plate||'';
    }
  } else {
    const c=getCar(state.currentCarId);
    if(c){tDot=c.color||'#888'; tName=`${c.make||''} ${c.model||''}`.trim(); tPlate=c.plate||'';}
    else{tDot='var(--text2)'; tName=cs?'Vybrat vozidlo':'Select vehicle';}
  }
  // triggerLabel dot: if it is a car colour, use carDotHtml; otherwise a plain span for system colours.
  const isCarColor = tDot && !tDot.startsWith('var(');
  const triggerDot = isCarColor
    ? carDotHtml(tDot, 'csw-dot')
    : `<span class="csw-dot" style="background:${tDot}"></span>`;
  const triggerLabel=`${triggerDot}<span class="csw-make">${esc(tName)}</span>${tPlate?`<span class="csw-plate">${esc(tPlate)}</span>`:''}` ;

  // Menu items
  const makeCar=(c,extraCls,action)=>{
    const isAct=isCtx?(c.id===ctxVal):(c.id===state.currentCarId);
    return `<div class="csw-menu-item ${extraCls} ${isAct?'active':''}" data-action="${action}" data-id="${safeId(c.id)}">`
      +carDotHtml(c.color||'#888', 'csw-dot')
      +`<span class="csw-make">${esc(`${c.make||''} ${c.model||''}`.trim())}</span>`
      +(c.plate?`<span class="csw-plate">${esc(c.plate)}</span>`:'')
      +`</div>`;
  };

  let menuHtml='';
  if(isCtx){
    // Aggregate options at top
    const allActAct=!ctxVal;
    const allAct=ctxVal==='__all__';
    menuHtml+=`<div class="csw-menu-item ${allActAct?'active':''}" data-action="${selFn}" data-id="__all__active">`
      +`<span class="csw-dot" style="background:var(--accent)"></span>`
      +`<span class="csw-make">${cs?`Všechna v provozu (${activeCars.length})`:`All in service (${activeCars.length})`}</span></div>`;
    if(archivedCars.length){
      menuHtml+=`<div class="csw-menu-item ${allAct?'active':''}" data-action="${selFn}" data-id="__all__">`
        +`<span class="csw-dot" style="background:var(--text2)"></span>`
        +`<span class="csw-make">${cs?`Všechna vč. archivu (${state.cars.length})`:`All incl. archive (${state.cars.length})`}</span></div>`;
    }
    menuHtml+='<div class="csw-menu-sep"></div>';
    if(activeCars.length){
      menuHtml+=`<div class="csw-menu-label">${t('active_vehicles')}</div>`;
      menuHtml+=activeCars.map(c=>makeCar(c,'',selFn)).join('');
    }
    if(archivedCars.length){
      menuHtml+='<div class="csw-menu-sep"></div>';
      menuHtml+=`<div class="csw-menu-label">${t('vehicle_archive')}</div>`;
      menuHtml+=archivedCars.map(c=>makeCar(c,'csw-inactive',selFn)).join('');
    }
  } else {
    if(activeCars.length){
      menuHtml+=`<div class="csw-menu-label">${t('active_vehicles')}</div>`;
      menuHtml+=activeCars.map(c=>makeCar(c,'','switchCar')).join('');
    }
    if(archivedCars.length){
      menuHtml+='<div class="csw-menu-sep"></div>';
      menuHtml+=`<div class="csw-menu-label">${t('vehicle_archive')}</div>`;
      menuHtml+=archivedCars.map(c=>makeCar(c,'csw-inactive','switchCar')).join('');
    }
  }

  // CSS variable --csw-car-color for the trigger's left border — only for car colours, not system ones.
  const triggerColorStyle = isCarColor ? `style="--csw-car-color:${tDot}"` : '';

  bar.innerHTML=`<span class="csw-bar-label">${cs?'Vozidlo':'Vehicle'}</span>`
    +`<div class="csw-dropdown" id="csw-dropdown">`
    +`<button class="csw-trigger" id="csw-trigger" ${triggerColorStyle} data-action="toggleCswMenu" aria-haspopup="listbox" aria-expanded="false">`
    +triggerLabel+`<span class="csw-arrow">▾</span></button>`
    +`<div class="csw-menu" id="csw-menu" style="display:none" role="listbox">${menuHtml}</div>`
    +`</div>`;
}

function toggleCswMenu(){
  const menu=document.getElementById('csw-menu');
  const trigger=document.getElementById('csw-trigger');
  const bd=document.getElementById('csw-backdrop');
  if(!menu||!trigger) return;
  const isOpen=menu.style.display==='none';
  menu.style.display=isOpen?'block':'none';
  trigger.classList.toggle('open',isOpen);
  trigger.setAttribute('aria-expanded',String(isOpen));
  if(bd) bd.classList.toggle('open',isOpen);
}

function closeCswMenu(){
  const menu=document.getElementById('csw-menu');
  const trigger=document.getElementById('csw-trigger');
  const bd=document.getElementById('csw-backdrop');
  if(menu) menu.style.display='none';
  if(trigger){trigger.classList.remove('open');trigger.setAttribute('aria-expanded','false');}
  if(bd) bd.classList.remove('open');
}

function selectAnalyticsCar(val){
  state.analyticsCarId=val==='__all__active'?null:val;
  // Also sync currentCarId when a real car is picked (helps navigation to other pages)
  if(val&&val!=='__all__active'&&val!=='__all__') state.currentCarId=val;
  closeCswMenu();
  renderCarSwitcher();
  renderPage();
}
function selectRemindersCar(val){
  state.remindersCarId=val==='__all__active'?null:val;
  if(val&&val!=='__all__active'&&val!=='__all__') state.currentCarId=val;
  closeCswMenu();
  renderCarSwitcher();
  renderPage();
}
function selectDiaryCar(val){
  state.diaryCarId=val==='__all__active'?null:val;
  if(val&&val!=='__all__active'&&val!=='__all__') state.currentCarId=val;
  closeCswMenu();
  renderCarSwitcher();
  renderPage();
}

function setAnalyticsTab(tab){
  state.analyticsTab=tab;
  renderPage();
}

function switchCar(id){
  closeCswMenu();
  state.currentCarId=id;
  state.page=1;state.fuelPage=1;
  state.filterCat='';state.search='';state.fuelSearch='';
  renderCarSwitcher();
  renderPage();
}

function handleGlobalSearch(val){
  state.carSearch = val;
  if(state.currentPage !== 'fleet') showPage('fleet');
  else renderFleet();
}

function showPage(page){
  state.currentPage=page;
  document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));
  document.getElementById('nav-'+page)?.classList.add('active');
  const onSettings = page==='settings' || page==='data-management';
  const onFleet = page==='fleet';
  const onEdit = page==='vehicle-edit' || page==='vehicle-wizard';
  const fuelBtn=document.getElementById('add-fuel-btn');
  const recBtn=document.getElementById('add-record-btn');
  const searchWrap=document.querySelector('.topbar-search-wrap');
  
  if(fuelBtn) fuelBtn.style.display=(onSettings||onFleet||onEdit)?'none':'';
  if(recBtn) recBtn.style.display=(onSettings||onFleet||onEdit)?'none':'';
  if(searchWrap) searchWrap.style.visibility=(onSettings||onEdit)?'hidden':'visible';

  closeSidebarOnMobile();
  renderCarSwitcher();
  renderPage();
}

function renderPage(){
  const car=getCar(state.currentCarId);
  const cs=state.lang==='cs';
  const page=state.currentPage;
  const pageNames={
    fleet:cs?'Přehled vozů':'Fleet',
    dashboard:t('dashboard'),records:t('records'),fuel:t('fuel'),
    analytics:t('analytics'),reminders:t('reminders'),
    service:t('service'),
    diary:t('diary_title'),
    settings:cs?'Nastavení':'Settings',
    'data-management':cs?'Správa dat':'Data management',
    'vehicle-edit':cs?'Upravit vozidlo':'Edit vehicle',
    'vehicle-wizard':cs?'Nové vozidlo':'New vehicle'
  };
  const pageName=pageNames[page]||page;
  const activeCars=state.cars.filter(c=>!isCarArchived(c));

  let subtitle='';
  if(page==='analytics'){
    const v=state.analyticsCarId;
    if(!v) subtitle=cs?`Všechna v provozu (${activeCars.length})`:`All in service (${activeCars.length})`;
    else if(v==='__all__') subtitle=cs?`Všechna vč. archivu (${state.cars.length})`:`All incl. archive (${state.cars.length})`;
    else{ const c=getCar(v); subtitle=c?`${c.make||''} ${c.model||''}`.trim():''; }
  } else if(page==='reminders'){
    const v=state.remindersCarId;
    if(!v) subtitle=cs?`Všechna v provozu (${activeCars.length})`:`All in service (${activeCars.length})`;
    else{ const c=getCar(v); subtitle=c?`${c.make||''} ${c.model||''}`.trim():''; }
  } else if(page==='diary'){
    const v=state.diaryCarId;
    if(!v) subtitle=cs?`Všechna v provozu (${activeCars.length})`:`All in service (${activeCars.length})`;
    else if(v==='__all__') subtitle=cs?`Všechna vč. archivu (${state.cars.length})`:`All incl. archive (${state.cars.length})`;
    else{ const c=getCar(v); subtitle=c?`${c.make||''} ${c.model||''}`.trim():''; }
  } else if(page==='vehicle-edit'){
    const editCar=getCar(state.editingCarId);
    subtitle=editCar?`${editCar.make||''} ${editCar.model||''}`.trim():'';
  } else if(!['settings','data-management','fleet','vehicle-wizard'].includes(page)&&car){
    subtitle=`${car.make||''} ${car.model||car.name||''} ${car.plate?'('+car.plate+')':''}`.trim();
  }

  document.getElementById('page-title').innerHTML=
    esc(pageName)+(subtitle?` <span>— ${esc(subtitle)}</span>`:'');

  const pages={fleet:renderFleet,dashboard:renderDashboard,records:renderRecords,fuel:renderFuelPage,analytics:renderAnalytics,reminders:renderRemindersPage,service:renderServicePage,diary:renderDiaryPage,settings:renderSettings,'data-management':renderDataManagement,'vehicle-edit':renderCarEditPage,'vehicle-wizard':renderVehicleWizard};
  const contentEl = document.getElementById('content');
  contentEl.innerHTML='';
  contentEl.classList.remove('page-in');
  void contentEl.offsetWidth; // restart CSS animation
  contentEl.classList.add('page-in');
  pages[page]?.();
}


// ─── HELPERS — shared between edit page & wizard ─────────────

// Fill all form fields from a car object (shared by edit page and wizard)
function fillCarForm(car){
  const cs = state.lang==='cs';
  // Basic
  document.getElementById('c-make').value  = car?.make||'';
  document.getElementById('c-model').value = car?.model||'';
  document.getElementById('c-year').value  = car?.year||'';
  document.getElementById('c-plate').value = car?.plate||'';
  document.getElementById('c-vin').value   = car?.vin||'';
  document.getElementById('c-fueltype').value = car?.fuelType||'';
  document.getElementById('c-startodo').value = car?.startOdo||'';
  document.getElementById('c-note').value     = car?.note||'';
  // Dates basic
  setDateTriple('c-acquired',      car?.acquired||'');
  setDateTriple('c-decommissioned',car?.decommissioned||'');
  // Status + classification (v3.15)
  const stSel = document.getElementById('c-status');
  if(stSel){
    const norm = CAR_STATUSES.includes(car?.status) ? car.status
               : (car?.status==='active'?'operational':car?.status==='inactive'?'storage':'operational');
    stSel.value = norm;
  }
  const clSel = document.getElementById('c-classification');
  if(clSel) clSel.value = CAR_CLASSIFICATIONS.includes(car?.classification) ? car.classification : 'standard';
  // Sale fields
  setVal('c-sale-price', car?.salePrice||'');
  setVal('c-sale-url',   car?.saleAdUrl||'');
  toggleSaleFields();
  // Docs
  setDateTriple('c-stk',    car?.stk||'');    setVal('c-stk-warn',    car?.stkWarn??30);
  setDateTriple('c-emission',car?.emission||'');setVal('c-emission-warn',car?.emissionWarn??30);
  setDateTriple('c-pov',    car?.pov||'');    setVal('c-pov-warn',    car?.povWarn??30);
  setDateTriple('c-ins',    car?.insurance||'');setVal('c-ins-warn',  car?.insuranceWarn??30);
  setDateTriple('c-assist', car?.assist||''); setVal('c-assist-warn', car?.assistWarn??30);
  setDateTriple('c-vignette', car?.vignette||''); setVal('c-vignette-warn', car?.vignetteWarn??30);
  // Service
  setVal('c-oil-interval', car?.oilInterval||'');
  setVal('c-oil-last',     car?.oilLastKm||'');
  setVal('c-oil-warn',     car?.oilWarn??1000);
  setVal('c-oil-type',     car?.oilType||'');
  setVal('c-coolant-type', car?.coolantType||'');
  // Color swatches
  state.selectedColor = car?.color||'#e8c547';
  document.querySelectorAll('.color-swatch').forEach(s=>{
    s.classList.toggle('selected', s.dataset.color===state.selectedColor);
    s.onclick=()=>{ state.selectedColor=s.dataset.color; document.querySelectorAll('.color-swatch').forEach(x=>x.classList.remove('selected')); s.classList.add('selected'); };
  });
  // Tyres (rendered via renderTyreTab, filled after render)
  const tyreTab = document.getElementById('car-tab-tyres');
  if(tyreTab) renderTyreTab(car);
  // Date pickers & nav
  setupDatePickers();
  document.querySelectorAll('.date-triple').forEach(wrap=>{
    const prefix=wrap.id.replace('-wrap','');
    initDateTripleNav(prefix);
  });
  // Drivetrain — set toggle and service field values (HTML is already generated by the builder).
  const autoEl=document.getElementById('c-has-automatic');
  const x4El=document.getElementById('c-has-4x4');
  if(autoEl){ autoEl.checked=_carEditDrivetrain.hasAutomatic; }
  if(x4El){ x4El.checked=_carEditDrivetrain.has4x4; }
  // Only call saveCarEditDrivetrain if the toggles are in the DOM (basic section is open).
  if(autoEl||x4El) saveCarEditDrivetrain();
  setVal('c-gearbox-oil-interval', car?.gearboxOilInterval||'');
  setVal('c-gearbox-oil-last',     car?.gearboxOilLastKm||'');
  setVal('c-gearbox-oil-warn',     car?.gearboxOilWarn??1000);
  setVal('c-4x4-oil-interval',     car?.xferOilInterval||'');
  setVal('c-4x4-oil-last',         car?.xferOilLastKm||'');
  setVal('c-4x4-oil-warn',         car?.xferOilWarn??1000);
}

function setVal(id, val){
  const el=document.getElementById(id);
  if(el) el.value=val;
}

// Summary text for accordion header when section is closed
function sectionSummary(section, car){
  if(!car) return '';
  const cs=state.lang==='cs';
  if(section==='basic'){
    const parts=[car.make,car.model,car.year?'('+car.year+')':'',car.plate].filter(Boolean);
    if(car.hasAutomatic) parts.push(cs?'Automat':'Auto');
    if(car.has4x4) parts.push('4×4');
    return parts.join(' ');
  }
  if(section==='docs'){
    const today=new Date(); today.setHours(0,0,0,0);
    const dates=[{n:'STK',d:car.stk,w:car.stkWarn},{n:cs?'Emise':'Emiss.',d:car.emission,w:car.emissionWarn},{n:'POV',d:car.pov,w:car.povWarn},{n:cs?'Dálnice':'Vignette',d:car.vignette,w:car.vignetteWarn}];
    const due=dates.filter(x=>{ if(!x.d) return false; const diff=Math.round((new Date(x.d+'T12:00:00')-today)/86400000); return diff<(x.w||30); });
    if(due.length) return due.map(x=>x.n).join(', ');
    const next=dates.filter(x=>x.d).sort((a,b)=>a.d.localeCompare(b.d))[0];
    return next?next.n+' '+fmtDate(next.d):'';
  }
  if(section==='service'){
    const parts=[];
    if(car.oilInterval) parts.push((cs?'Olej ':'Oil ')+fmtNum(car.oilInterval)+' km');
    if(car.oilType) parts.push(car.oilType);
    if(car.hasAutomatic&&car.gearboxOilInterval) parts.push((cs?'Převodovka ':'Gearbox ')+fmtNum(car.gearboxOilInterval)+' km');
    if(car.has4x4&&car.xferOilInterval) parts.push('4×4 '+fmtNum(car.xferOilInterval)+' km');
    return parts.join(' · ');
  }
  if(section==='notes'){
    const first=(car.note||'').split('\n').map(l=>l.replace(/^\s*(#{1,3}|[-*+]|\d{1,3}[.)])\s+/,'').replace(/[*_~`]/g,'').trim()).find(Boolean);
    return first||'';
  }
  if(section==='tyres'){
    const t=car.tyres;
    if(!t) return '';
    const s=car.tyreAllSeason?tyreSummary(t.allseason):tyreSummary(t.summer);
    return typeof s==='string'?s:(s?.front||'');
  }
  return '';
}

function toggleEditSection(name){
  if(window.innerWidth>=1200) return; // Desktop: all sections always visible via CSS grid
  state.openSection = state.openSection===name ? null : name;
  // Re-render edit page to reflect new open state
  renderCarEditPage();
  // After re-render, scroll opened section into view
  if(state.openSection){
    setTimeout(()=>{
      const el=document.getElementById('section-'+state.openSection);
      if(el) el.scrollIntoView({behavior:'smooth', block:'start'});
    }, 50);
  }
}

// ─── VEHICLE EDIT PAGE ─────────────────────────────────────────
function renderCarEditPage(){
  const el = document.getElementById('content');
  const car = getCar(state.editingCarId);
  if(!car){ showPage(state.editReturnPage||'fleet'); return; }
  const cs = state.lang==='cs';

  const sections=[
    {id:'basic',   title:cs?'Základní informace':'Basic info',
      form: buildBasicSectionForm(cs)},
    {id:'docs',    title:cs?'Dokumenty & termíny':'Documents & dates',
      form: buildDocsSectionForm(cs)},
    {id:'service', title:cs?'Servis':'Service',
      form: buildServiceSectionForm(cs, _carEditDrivetrain.hasAutomatic, _carEditDrivetrain.has4x4)},
    {id:'tyres',   title:cs?'Pneumatiky':'Tyres',
      form:`<div id="car-tab-tyres"></div>`},
    {id:'notes',   title:cs?'Poznámky':'Notes',
      form: buildNotesSectionForm(cs, false)},
  ];

  const accordionHtml = sections.map(sec=>{
    const isOpen = state.openSection===sec.id;
    const summary = sectionSummary(sec.id, car);
    return `<div class="edit-section" id="section-${sec.id}">
      <div class="edit-section-head" data-action="toggleEditSection" data-id="${sec.id}">
        <span class="edit-section-title">${sec.title}</span>
        ${!isOpen&&summary?`<span class="edit-section-summary">${summary}</span>`:''}
        <span class="edit-section-chevron${isOpen?' open':''}">▶</span>
      </div>
      <div class="edit-section-body${isOpen?' open':''}">
        ${sec.form}
      </div>
    </div>`;
  }).join('');

  el.innerHTML=`
    <div class="edit-accordion-outer">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:22px;flex-wrap:wrap;">
        ${carDotHtml(car.color||'#888','car-header-dot')}
        <div>
          <div style="font-size:1.15rem;font-weight:700;letter-spacing:-.02em">${esc(car.make)} ${esc(car.model)} ${car.year?'('+esc(car.year)+')':''}</div>
          <div style="font-size:.78rem;color:var(--text2);font-family:var(--font-mono)">${esc(car.plate||'—')} · ${fmtNum(getMaxOdo(car.id))} km</div>
        </div>
      </div>
      <div class="edit-accordion">${accordionHtml}</div>
    </div>
    <div class="edit-sticky-bar">
      <div class="edit-sticky-inner">
        <div class="edit-sticky-group edit-sticky-left">
          <button class="btn btn-danger" data-action="deleteCar">
            ${cs?'Smazat':'Delete'}
          </button>
          ${!isCarArchived(car)?`<button class="btn btn-ghost" data-action="archiveCar" data-id="${safeId(car.id)}" title="${cs?'Označit jako vyřazené (uloží se historie)':'Mark as decommissioned (history preserved)'}">
            ${cs?'Archivovat':'Archive'}
          </button>`:`<button class="btn btn-ghost" data-action="unarchiveCar" data-id="${safeId(car.id)}" title="${cs?'Vrátit do provozu':'Return to service'}">
            ${cs?'Vrátit z archivu':'Restore'}
          </button>`}
        </div>
        <div class="edit-sticky-group edit-sticky-right">
          <button class="btn btn-ghost" data-action="cancelCarEdit">
            ${cs?'Zrušit':'Cancel'}
          </button>
          <button class="btn btn-primary" data-action="saveCar">
            ${cs?'Uložit změny':'Save changes'}
          </button>
        </div>
      </div>
    </div>`;

  // Fill form values & init tyre tab
  fillCarForm(car);
}

function cancelCarEdit(){
  showPage(state.editReturnPage||'fleet');
}

// ─── VEHICLE WIZARD (new vehicle) ────────────────────────────
function renderVehicleWizard(){
  const el = document.getElementById('content');
  const cs = state.lang==='cs';
  const step = state.wizardStep||1;
  const steps=[
    {label:cs?'Základní':'Basic'},
    {label:cs?'Dokumenty':'Docs'},
    {label:cs?'Servis':'Service'},
    {label:cs?'Pneumatiky':'Tyres'},
  ];

  // Progress bar
  const progressHtml = `<div style="margin-bottom:6px">
    <div class="wizard-progress">
      ${steps.map((s,i)=>{
        const n=i+1;
        const cls=n<step?'done':n===step?'active':'pending';
        return (i>0?`<div class="wizard-line${n<=step?' done':''}"></div>`:'')
          +`<div class="wizard-dot ${cls}">${n<step?'✓':n}</div>`;
      }).join('')}
    </div>
    <div style="display:flex;justify-content:space-between;margin-top:6px">
      ${steps.map(s=>`<div class="wizard-step-label">${s.label}</div>`).join('')}
    </div>
  </div>`;

  const stepTitles=[
    cs?'Základní informace':'Basic information',
    cs?'Dokumenty & termíny':'Documents & dates',
    cs?'Servis':'Service info',
    cs?'Pneumatiky':'Tyres',
  ];
  const stepSubs=[
    cs?'Vyplňte značku, model a typ paliva (povinné)':'Enter make, model and fuel type (required)',
    cs?'Termíny platnosti dokumentů (volitelné)':'Document expiry dates (optional)',
    cs?'Olejové intervaly a poznámky (volitelné)':'Oil intervals and notes (optional)',
    cs?'Parametry pneumatik (volitelné)':'Tyre parameters (optional)',
  ];
  const stepForms=[
    buildBasicSectionForm(cs),
    buildDocsSectionForm(cs),
    buildServiceSectionForm(cs, _wizardDraftData['_hasAutomatic']||false, _wizardDraftData['_has4x4']||false)
      + buildNotesSectionForm(cs, true),
    `<div id="car-tab-tyres"></div>`,
  ];

  el.innerHTML=`
    <div class="wizard-wrap">
      ${progressHtml}
      <div class="wizard-header">
        <div class="wizard-header-title">${stepTitles[step-1]}</div>
        <div class="wizard-header-sub">${stepSubs[step-1]}</div>
      </div>
      <div class="wizard-body">
        ${stepForms[step-1]}
      </div>
      <div class="wizard-sticky">
        <span class="wizard-step-info">${cs?'Krok':'Step'} ${step} ${cs?'z':'of'} ${steps.length}</span>
        ${step>1?`<button class="btn btn-ghost" data-action="wizardBack">← ${cs?'Zpět':'Back'}</button>`:''}
        ${step<steps.length
          ?`<button class="btn btn-primary" data-action="wizardNext">${cs?'Další':'Next'} →</button>`
          :`<button class="btn btn-primary" data-action="saveCar">${cs?'Vytvořit vozidlo':'Create vehicle'}</button>`}
      </div>
    </div>`;

  // For step 1 pre-fill nothing (new car); for step 4 render tyre tab
  if(step===4) renderTyreTab(null);
  setupDatePickers();
  document.querySelectorAll('.date-triple').forEach(wrap=>{
    const prefix=wrap.id.replace('-wrap','');
    initDateTripleNav(prefix);
  });
  // Re-init color swatches
  state.selectedColor = state.selectedColor||'#e8c547';
  document.querySelectorAll('.color-swatch').forEach(s=>{
    s.classList.toggle('selected', s.dataset.color===state.selectedColor);
    s.onclick=()=>{ state.selectedColor=s.dataset.color; document.querySelectorAll('.color-swatch').forEach(x=>x.classList.remove('selected')); s.classList.add('selected'); };
  });
  // Status dropdown init (v3.15 — default = '' so the user must pick a value)
  const stSel=document.getElementById('c-status');
  if(stSel && !stSel.dataset.init){ stSel.value=''; stSel.dataset.init='1'; }
  toggleSaleFields();
}

function wizardNext(){
  // Validate step 1 required fields
  if(state.wizardStep===1){
    const make=document.getElementById('c-make')?.value.trim();
    const model=document.getElementById('c-model')?.value.trim();
    const fuel=document.getElementById('c-fueltype')?.value;
    const stat=document.getElementById('c-status')?.value;
    if(!make||!model||!fuel){
      showToast(state.lang==='cs'?'Vyplňte značku, model a typ paliva':'Enter make, model and fuel type','error');
      return;
    }
    if(!CAR_STATUSES.includes(stat)){
      showToast(state.lang==='cs'?'Vyberte stav vozidla':'Please select a vehicle status','error');
      document.getElementById('c-status')?.focus();
      return;
    }
  }
  // Persist values between steps via state._wizardDraft
  _saveWizardDraft();
  state.wizardStep = Math.min(4, (state.wizardStep||1)+1);
  renderVehicleWizard();
  _loadWizardDraft();
  document.getElementById('content-scroll').scrollTop=0;
}

function wizardBack(){
  _saveWizardDraft();
  state.wizardStep = Math.max(1, (state.wizardStep||1)-1);
  renderVehicleWizard();
  _loadWizardDraft();
  document.getElementById('content-scroll').scrollTop=0;
}

// Draft persists wizard form values between step transitions
let _wizardDraftData = {};
// Drivetrain toggle state during vehicle edit (persists across tab switches).
let _carEditDrivetrain = {hasAutomatic:false, has4x4:false};

function _saveWizardDraft(){
  const ids=['c-make','c-model','c-year','c-plate','c-vin','c-fueltype','c-startodo','c-note',
    'c-stk-warn','c-emission-warn','c-pov-warn','c-ins-warn','c-assist-warn','c-vignette-warn',
    'c-oil-interval','c-oil-last','c-oil-warn','c-oil-type','c-coolant-type',
    'c-gearbox-oil-interval','c-gearbox-oil-last','c-gearbox-oil-warn',
    'c-4x4-oil-interval','c-4x4-oil-last','c-4x4-oil-warn'];
  ids.forEach(id=>{ const el=document.getElementById(id); if(el) _wizardDraftData[id]=el.value; });
  // Date triples — only capture triples that exist in the current step's DOM,
  // otherwise the previously entered value from another step would be wiped.
  ['c-acquired','c-decommissioned','c-stk','c-emission','c-pov','c-ins','c-assist','c-vignette'].forEach(p=>{
    if(document.getElementById(p+'-wrap')) _wizardDraftData[p]=getDateTriple(p);
  });
  _wizardDraftData['_color']=state.selectedColor;
  const stSel=document.getElementById('c-status');
  if(stSel) _wizardDraftData['_status']=stSel.value;
  const clSel=document.getElementById('c-classification');
  if(clSel) _wizardDraftData['_classification']=clSel.value;
  const spEl=document.getElementById('c-sale-price');
  if(spEl) _wizardDraftData['_salePrice']=spEl.value;
  const suEl=document.getElementById('c-sale-url');
  if(suEl) _wizardDraftData['_saleAdUrl']=suEl.value;
  const autoEl=document.getElementById('c-has-automatic');
  const x4El=document.getElementById('c-has-4x4');
  if(autoEl) _wizardDraftData['_hasAutomatic']=autoEl.checked;
  if(x4El) _wizardDraftData['_has4x4']=x4El.checked;
}

function _loadWizardDraft(){
  const d=_wizardDraftData;
  if(!Object.keys(d).length) return;
  const ids=['c-make','c-model','c-year','c-plate','c-vin','c-fueltype','c-startodo','c-note',
    'c-stk-warn','c-emission-warn','c-pov-warn','c-ins-warn','c-assist-warn','c-vignette-warn',
    'c-oil-interval','c-oil-last','c-oil-warn','c-oil-type','c-coolant-type'];
  ids.forEach(id=>{ const el=document.getElementById(id); if(el&&d[id]!==undefined) el.value=d[id]; });
  ['c-acquired','c-decommissioned','c-stk','c-emission','c-pov','c-ins','c-assist','c-vignette'].forEach(p=>{
    if(d[p]!==undefined) setDateTriple(p,d[p]||'');
  });
  if(d['_color']){ state.selectedColor=d['_color']; document.querySelectorAll('.color-swatch').forEach(s=>{ s.classList.toggle('selected',s.dataset.color===state.selectedColor); }); }
  const stSel=document.getElementById('c-status');
  if(stSel && d['_status']!==undefined){
    // Migration of legacy boolean draft (true=active, false=inactive)
    const v = d['_status']===true ? 'operational' : d['_status']===false ? 'storage' : d['_status'];
    if(CAR_STATUSES.includes(v)) stSel.value=v;
  }
  const clSel=document.getElementById('c-classification');
  if(clSel && d['_classification']!==undefined && CAR_CLASSIFICATIONS.includes(d['_classification'])){
    clSel.value = d['_classification'];
  }
  if(d['_salePrice']!==undefined) setVal('c-sale-price', d['_salePrice']);
  if(d['_saleAdUrl']!==undefined) setVal('c-sale-url',   d['_saleAdUrl']);
  toggleSaleFields();
  // Drivetrain — apply values (HTML is produced by buildBasicSectionForm / buildServiceSectionForm)
  setVal('c-gearbox-oil-interval', parseInt(d['c-gearbox-oil-interval'])||'');
  setVal('c-gearbox-oil-last',     parseInt(d['c-gearbox-oil-last'])||'');
  setVal('c-gearbox-oil-warn',     parseInt(d['c-gearbox-oil-warn'])||1000);
  setVal('c-4x4-oil-interval',     parseInt(d['c-4x4-oil-interval'])||'');
  setVal('c-4x4-oil-last',         parseInt(d['c-4x4-oil-last'])||'');
  setVal('c-4x4-oil-warn',         parseInt(d['c-4x4-oil-warn'])||1000);
  const autoElW=document.getElementById('c-has-automatic');
  const x4ElW=document.getElementById('c-has-4x4');
  if(autoElW&&d['_hasAutomatic']!==undefined){ autoElW.checked=d['_hasAutomatic']; }
  if(x4ElW&&d['_has4x4']!==undefined){ x4ElW.checked=d['_has4x4']; }
  // Only call saveCarEditDrivetrain if the toggles are in the DOM (step 0 — basic info)
  if(autoElW||x4ElW) saveCarEditDrivetrain();
}

// ─── FLEET DASHBOARD ─────────────────────────────────────────
function renderFleet(){
  const el=document.getElementById('content');
  const cs=state.lang==='cs';
  const sortCars = arr => arr.sort((a,b)=>`${a.make} ${a.model}`.localeCompare(`${b.make} ${b.model}`,'cs'));
  
  // Filtering logic for global search
  let filtered = state.cars;
  if(state.carSearch) {
    const q = state.carSearch.toLowerCase();
    filtered = filtered.filter(c => 
      (c.make||'').toLowerCase().includes(q) || 
      (c.model||'').toLowerCase().includes(q) || 
      (c.plate||'').toLowerCase().includes(q) ||
      (c.vin||'').toLowerCase().includes(q)
    );
  }

  const activeCars=sortCars(filtered.filter(c=>!isCarArchived(c)));
  const archivedCars=sortCars(filtered.filter(c=>isCarArchived(c)));
  const allFleetCars=[...activeCars,...archivedCars];

  if(!allFleetCars.length){
    if(state.carSearch){
      el.innerHTML=`<div class="empty"><div class="empty-icon">— —</div>
        <p>${cs?'Žádná vozidla neodpovídají hledání':'No vehicles match your search'}</p>
        <button class="btn btn-ghost" data-action="clearSearchInput" style="margin-top:16px;">${cs?'Zrušit hledání':'Clear search'}</button>
      </div>`;
    }else{
      el.innerHTML=`<div class="empty"><div class="empty-icon">— —</div>
        <p>${cs?'Žádná aktivní vozidla. Přidejte první vozidlo.':'No active vehicles. Add your first vehicle.'}</p>
        <button class="btn btn-primary" style="margin-top:16px;" data-action="openCarEdit">${cs?'Přidat vozidlo':'Add vehicle'}</button>
      </div>`;
    }
    return;
  }

  const today=new Date();today.setHours(0,0,0,0);

  function docStatus(date,warnDays){
    if(!date) return 'none';
    const diff=Math.round((new Date(date+'T12:00:00')-today)/86400000);
    return diff<0?'due':diff<(warnDays||30)?'warn':'ok';
  }
  function docLabel(name,date,warnDays,tooltip){
    if(!date) return `<span class="fleet-doc-pill none" title="${tooltip||''}">${name}</span>`;
    const sc=docStatus(date,warnDays);
    const diff=Math.round((new Date(date+'T12:00:00')-today)/86400000);
    const detail=diff<0?`−${Math.abs(diff)}d`:`+${diff}d`;
    return `<span class="fleet-doc-pill ${sc}" title="${tooltip||''} ${state.lang==='cs'?'(vyprší za':'(expires in'} ${diff} ${t('days')})">${name} <span style="opacity:.8">${detail}</span></span>`;
  }

  const cardsMap={};
  allFleetCars.forEach(car=>{
    cardsMap[car.id]=(car=>{
    const isActive=!isCarArchived(car) && !isCarSuspended(car); // used for “liveness” (oil, fuel, alerts)
    const isArchived=isCarArchived(car);
    const maxOdo=getMaxOdo(car.id);
    const fuels=getCarFuels(car.id);
    const lastFuel=fuels.length?[...fuels].sort((a,b)=>b.date.localeCompare(a.date))[0]:null;
    const avgC=avgConsumptionVal(car.id);

    // Oil km remaining
    let oilHtml='';
    if(isActive&&car.oilInterval&&car.oilLastKm){
      const left=(car.oilLastKm+car.oilInterval)-maxOdo;
      const sc=left<=0?'due':left<=(car.oilWarn||1000)?'warn':'ok';
      const label=left<=0
        ?`${cs?'Prošlé o':'Overdue by'} ${fmtNum(Math.abs(left))} km`
        :`${fmtNum(left)} km`;
      oilHtml=`<div class="fleet-row">
        <span class="fleet-row-label">${cs?'Olej motor.':'Engine oil'}</span>
        <span class="fleet-row-val ${sc}">${label}</span>
      </div>`;
    }
    // Gearbox oil
    if(isActive&&car.hasAutomatic&&car.gearboxOilInterval&&car.gearboxOilLastKm){
      const left=(car.gearboxOilLastKm+car.gearboxOilInterval)-maxOdo;
      const sc=left<=0?'due':left<=(car.gearboxOilWarn||1000)?'warn':'ok';
      const label=left<=0?`${cs?'Prošlé o':'Overdue by'} ${fmtNum(Math.abs(left))} km`:`${fmtNum(left)} km`;
      oilHtml+=`<div class="fleet-row">
        <span class="fleet-row-label">${cs?'Převodovka':'Gearbox'}</span>
        <span class="fleet-row-val ${sc}">${label}</span>
      </div>`;
    }
    // 4x4 transfer-case oil
    if(isActive&&car.has4x4&&car.xferOilInterval&&car.xferOilLastKm){
      const left=(car.xferOilLastKm+car.xferOilInterval)-maxOdo;
      const sc=left<=0?'due':left<=(car.xferOilWarn||1000)?'warn':'ok';
      const label=left<=0?`${cs?'Prošlé o':'Overdue by'} ${fmtNum(Math.abs(left))} km`:`${fmtNum(left)} km`;
      oilHtml+=`<div class="fleet-row">
        <span class="fleet-row-label">${cs?'Čtyřkolka':'4×4'}</span>
        <span class="fleet-row-val ${sc}">${label}</span>
      </div>`;
    }

    // Last fuel
    let fuelHtml='';
    if(isActive&&lastFuel){
      const diff=Math.round((today-new Date(lastFuel.date+'T12:00:00'))/86400000);
      const when=diff===0?(cs?'dnes':'today'):diff===1?(cs?'včera':'yesterday'):`${diff} ${cs?'dní':'days'}`;
      fuelHtml=`<div class="fleet-row">
        <span class="fleet-row-label">${cs?'Tankování':'Last refuel'}</span>
        <span class="fleet-row-val">${when} · ${fmtNum(lastFuel.liters,1)} l</span>
      </div>`;
    }

    // Doc pills — only show docs that have a date set
    const docHtml=`<div class="fleet-doc-row">
      ${(()=>{
        // Planned service — badge has priority (in_progress overrides planned)
        const activeJob = getActiveJobForCar(car.id);
        if(activeJob){
          const shop = activeJob.shop ? ` · ${esc(activeJob.shop)}` : '';
          const tip = (cs?'Od ':'From ')+fmtDate(activeJob.startDate)+(activeJob.endDate?` → ${fmtDate(activeJob.endDate)}`:'');
          return `<span class="fleet-doc-pill in_service" title="${esc(tip)}${esc(shop)}">🔧 ${esc(t('job_in_service_badge'))}${shop}</span>`;
        }
        const nextJob = getNextPlannedJobForCar(car.id);
        if(nextJob){
          const shop = nextJob.shop ? ` · ${esc(nextJob.shop)}` : '';
          const tip = (cs?'Plán: ':'Scheduled: ')+fmtDate(nextJob.startDate);
          return `<span class="fleet-doc-pill scheduled" title="${esc(tip)}${esc(shop)}">📅 ${esc(t('job_planned_badge'))} · ${fmtDate(nextJob.startDate)}</span>`;
        }
        return '';
      })()}
      ${car.stk?docLabel('STK',car.stk,car.stkWarn,cs?'Státní technická kontrola':'Technical Inspection'):''}
      ${car.pov?docLabel('POV',car.pov,car.povWarn,cs?'Povinné ručení':'Liability Insurance'):''}
      ${car.emission?docLabel(cs?'Emise':'Emiss.',car.emission,car.emissionWarn,cs?'Měření emisí':'Emission Check'):''}
      ${car.insurance?docLabel(cs?'Havar':'Comp.',car.insurance,car.insuranceWarn,cs?'Havarjní pojištění':'Comprehensive Insurance'):''}
      ${car.assist?docLabel(cs?'Asist':'Assist',car.assist,car.assistWarn,cs?'Asistenční služby':'Roadside Assistance'):''}
      ${car.vignette?docLabel(cs?'Dálnice':'Vignette',car.vignette,car.vignetteWarn,cs?'Dálniční známka':'Motorway vignette'):''}
      ${car.hasAutomatic?`<span class="fleet-doc-pill" style="background:var(--amber-dim);color:var(--amber);border-color:transparent">${cs?'Automat':'Auto'}</span>`:''}
      ${car.has4x4?`<span class="fleet-doc-pill" style="background:var(--amber-dim);color:var(--amber);border-color:transparent">4×4</span>`:''}
    </div>`;

    // Overall alert level — only for active cars
    const docStatuses=isActive?[
      docStatus(car.stk,car.stkWarn),docStatus(car.pov,car.povWarn),
      docStatus(car.emission,car.emissionWarn),docStatus(car.insurance,car.insuranceWarn),
      docStatus(car.assist,car.assistWarn),docStatus(car.vignette,car.vignetteWarn)
    ]:[];
    const oilLeft=isActive&&car.oilInterval&&car.oilLastKm?(car.oilLastKm+car.oilInterval)-maxOdo:999999;
    const oilSc=oilLeft<=0?'due':oilLeft<=(car.oilWarn||1000)?'warn':'ok';
    const gearboxLeft=isActive&&car.hasAutomatic&&car.gearboxOilInterval&&car.gearboxOilLastKm?(car.gearboxOilLastKm+car.gearboxOilInterval)-maxOdo:999999;
    const gearboxSc=gearboxLeft<=0?'due':gearboxLeft<=(car.gearboxOilWarn||1000)?'warn':'ok';
    const xferLeft=isActive&&car.has4x4&&car.xferOilInterval&&car.xferOilLastKm?(car.xferOilLastKm+car.xferOilInterval)-maxOdo:999999;
    const xferSc=xferLeft<=0?'due':xferLeft<=(car.xferOilWarn||1000)?'warn':'ok';
    const allStatuses=isActive?[...docStatuses,oilSc,gearboxSc,xferSc]:[];
    const cardAccent=!isActive?'var(--border)':allStatuses.includes('due')?'var(--red)':allStatuses.includes('warn')?'var(--amber)':'var(--border)';

    const statusCls = car.status || 'operational';
    const classPill = (car.classification && car.classification!=='standard')
      ? `<span class="class-badge ${esc(car.classification)}">${esc(carClassificationLabel(car.classification))}</span>` : '';
    const salePill = (car.status==='for_sale' && car.salePrice)
      ? `<span class="class-badge for-sale-price" title="${esc(t('sale_price'))}">${esc(t('sale_price'))}: ${fmtMoney(car.salePrice)}</span>` : '';

    return `<div class="fleet-card ${isArchived?'archived':''}" style="border-color:${cardAccent}" data-action="selectCar" data-id="${safeId(car.id)}">
      <div class="fleet-card-header">
        ${carDotHtml(car.color||'#888', 'fleet-card-dot')}
        <div class="fleet-card-title">
          <div class="fleet-card-name">${esc(car.make||'')} ${esc(car.model||'')} ${car.year?'('+esc(car.year)+')':''}</div>
          <div class="fleet-card-sub">${esc(car.plate||'—')}</div>
        </div>
        <span class="fleet-card-km">${fmtNum(maxOdo)} km</span>
      </div>
      <div class="fleet-card-body">
        ${docHtml}
        ${oilHtml}
        ${fuelHtml}
        ${avgC>0?`<div class="fleet-row">
          <span class="fleet-row-label">${cs?'Průměrná spotřeba':'Avg consumption'}</span>
          <span class="fleet-row-val">${fmtNum(avgC,1)} l/100 km</span>
        </div>`:''}
      </div>
      <div class="fleet-card-footer" style="${!isActive?'opacity:.7':''}"> 
        <span class="status-badge st-${statusCls}">${esc(carStatusLabel(car.status))}</span>
        ${classPill}
        ${salePill}
        <div style="flex:1"></div>
        <button class="btn btn-ghost" style="font-size:.78rem;padding:6px 12px;min-height:36px;" data-action="openCarEdit" data-id="${safeId(car.id)}" data-stop-propagation="1" title="${cs?'Upravit vozidlo':'Edit vehicle'}">${cs?'Upravit':'Edit'}</button>
      </div>
    </div>`;
  })(car);
  });

  // ── Fleet highlight statistics ───────────────────
  const allActive=state.cars.filter(c=>!isCarArchived(c));
  const fleetTotalCost=allActive.reduce((s,c)=>s+getServiceCost(c.id)+getTotalFuelCost(c.id)+getPurchaseCost(c.id),0);
  const fleetTotalKm=allActive.reduce((s,c)=>s+getKmDriven(c.id),0);
  // Most expensive vehicle (service + fuel + purchase)
  const costByCar=allActive.map(c=>({car:c,cost:getServiceCost(c.id)+getTotalFuelCost(c.id)+getPurchaseCost(c.id)}))
    .sort((a,b)=>b.cost-a.cost);
  const topCar=costByCar[0];
  // Average cost per km (weighted — total cost / total km, excluding purchase)
  const fleetRunCost=allActive.reduce((s,c)=>s+getServiceCost(c.id)+getTotalFuelCost(c.id),0);
  const fleetCostPerKm=fleetTotalKm>0?fleetRunCost/fleetTotalKm:0;

  const archCollapsed = state.archiveCollapsed===true; // default false (expanded)
  el.innerHTML=`
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;flex-wrap:wrap;gap:10px;">
      <div></div>
      <button class="btn btn-ghost" data-action="openCarEdit" style="font-size:.82rem;">
        + ${cs?'Přidat vozidlo':'Add vehicle'}
      </button>
    </div>
    ${''}
    ${activeCars.length?`<div class="section-title" style="margin-bottom:12px;">${t('active_vehicles')} <span style="color:var(--text3);font-weight:400">(${activeCars.length})</span></div><div class="fleet-grid" style="margin-bottom:28px;">${activeCars.map(c=>cardsMap[c.id]).join('')}</div>`:''}
    ${archivedCars.length?`
      <div class="section-title job-section-collapse ${archCollapsed?'collapsed':''}" data-action="toggleArchiveSection" style="margin-bottom:12px;color:var(--text2);cursor:pointer;">
        <span class="chev">▼</span> ${t('vehicle_archive')} <span style="color:var(--text3);font-weight:400">(${archivedCars.length})</span>
      </div>
      <div class="fleet-grid" id="fleet-archive-grid" ${archCollapsed?'style="display:none"':''}>${archivedCars.map(c=>cardsMap[c.id]).join('')}</div>`
    :''}`;
}

// ─── DASHBOARD ───────────────────────────────────────────────
function renderDashboard(){
  const el=document.getElementById('content');
  const car=getCar(state.currentCarId);
  if(!car){el.innerHTML=`<div class="empty"><div class="empty-icon">— —</div><p>${t('no_car')}</p></div>`;return;}

  const recs=getCarRecords(car.id);
  const fuels=getCarFuels(car.id);
  const cs=state.lang==='cs';
  // Calculations — all go through shared helpers (same logic as Analytics)
  const maxOdo=getMaxOdo(car.id);
  const kmDriven=getKmDriven(car.id);
  const total=getServiceCost(car.id)+getTotalFuelCost(car.id)+getPurchaseCost(car.id);
  const costPerKm=getCostPerKm(car.id);          // EXCLUDING vehicle purchase
  const avgConsumption=avgConsumptionVal(car.id); // full-tank method
  const kmThisYear=getKmThisYear(car.id);

  const alerts=buildAlerts(car);
  // Also inject automatic tire-change reminders into dashboard alerts
  getAutoReminders(car).filter(r=>r.id.includes('tire')).forEach(r=>{
    alerts.push({level:r.sc==='due'?'danger':'warn', title:r.name, detail:r.detail});
  });
  const alertsHtml=alerts.length?`<div class="alerts-list">${alerts.map(a=>`
    <div class="alert-item ${a.level}">
      <span class="alert-icon"></span>
      <span class="alert-text"><strong>${esc(a.title)}</strong><small>${esc(a.detail)}</small></span>
    </div>`).join('')}</div>`:'';

  // Doc cards
  const today=new Date();today.setHours(0,0,0,0);
  function docCard(label,date,warnDays,tooltip){
    if(!date)return`<div class="doc-card" title="${tooltip||''}"><div class="doc-label">${label}</div><div class="doc-date" style="color:var(--text3)">—</div></div>`;
    const d=new Date(date+'T12:00:00');const diff=Math.round((d-today)/86400000);
    const cls=diff<0?'due':diff<(warnDays||30)?'warn':'ok';
    const meta=diff<0?`<span style="color:var(--red)">${Math.abs(diff)} ${t('days')} ${state.lang==='cs'?'prošlé':'overdue'}</span>`:`${diff} ${t('days')}`;
    return`<div class="doc-card ${cls}" title="${tooltip||''} — ${state.lang==='cs'?'vyprší':'expires'}: ${fmtDate(date)}"><div class="doc-label">${label}</div><div class="doc-date">${fmtDate(date)}</div><div class="doc-meta">${meta}</div></div>`;
  }

  const lastFuel=fuels.length?[...fuels].sort((a,b)=>b.date.localeCompare(a.date)||b.odo-a.odo)[0]:null;
  const recent=[...recs].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);

  el.innerHTML=`
    ${alertsHtml}
    <div class="car-header">
      ${carDotHtml(car.color||'#888', 'car-header-dot')}
      <div class="car-header-info">
        <div class="car-header-name">${esc(car.make||'')} ${esc(car.model||'')} ${car.year?'('+esc(car.year)+')':''}</div>
        <div class="car-header-meta">
          ${[
            car.plate?`<strong>${esc(car.plate)}</strong>`:'',
            car.vin?`VIN: ${esc(car.vin)}`:'',
            car.fuelType?esc(FUEL_TYPE_LABELS[car.fuelType]?.[state.lang]||car.fuelType):'',
            fmtNum(maxOdo)+' km',
            car.acquired?(cs?'od':'since')+' '+fmtDate(car.acquired):'',
            car.decommissioned?(cs?'vyřazeno':'decom.')+' '+fmtDate(car.decommissioned):'',
          ].filter(Boolean).join(' · ')}
          <span class="status-badge st-${car.status||'operational'}" style="margin-left:8px;">${esc(carStatusLabel(car.status))}</span>
          ${(car.classification&&car.classification!=='standard')?`<span class="class-badge ${esc(car.classification)}" style="margin-left:6px">${esc(carClassificationLabel(car.classification))}</span>`:''}
          ${(car.status==='for_sale'&&car.salePrice)?`<span class="class-badge for-sale-price" style="margin-left:6px">${fmtMoney(car.salePrice)}</span>`:''}
          ${(car.status==='for_sale'&&car.saleAdUrl)?`<a class="class-badge for-sale-price" style="margin-left:6px;text-decoration:none" href="${esc(car.saleAdUrl)}" target="_blank" rel="noopener noreferrer" title="${esc(car.saleAdUrl)}">${cs?'Inzerát':'Listing'} ↗</a>`:''}
          ${car.hasAutomatic?`<span class="cat-badge" style="background:rgba(108,143,255,.12);color:var(--accent);margin-left:6px">${cs?'Automat':'Auto'}</span>`:''}
          ${car.has4x4?`<span class="cat-badge" style="background:rgba(52,211,153,.12);color:var(--green);margin-left:4px">4×4</span>`:''}
          ${(car.oilType||car.coolantType)?`<span style="display:block;margin-top:4px;color:var(--text3)">${[
            car.oilType?(cs?'Olej: ':'Oil: ')+esc(car.oilType):'',
            car.coolantType?(cs?'Chladivo: ':'Coolant: ')+esc(car.coolantType):'',
          ].filter(Boolean).join(' · ')}</span>`:''}
        </div>
      </div>
      <button class="row-btn" data-action="openCarEdit" data-id="${safeId(car.id)}" style="width:36px;height:36px;flex-shrink:0;" title="${state.lang==='cs'?'Upravit vozidlo':'Edit vehicle'}"><span class="edit-icon">✏</span></button>
    </div>

    <div class="doc-row" style="${isCarArchived(car)?'display:none':'display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px;margin-bottom:22px'}">
      ${isCarArchived(car)?'':`
      ${docCard(t('stk'),car.stk,car.stkWarn,cs?'Státní technická kontrola':'Technical Inspection')}
      ${docCard(t('emission'),car.emission,car.emissionWarn,cs?'Měření emisí':'Emission Check')}
      ${docCard(t('pov'),car.pov,car.povWarn,cs?'Povinné ručení':'Liability Insurance')}
      ${car.insurance?docCard(state.lang==='cs'?'Havarijní poj.':'Comp. ins.',car.insurance,car.insuranceWarn,state.lang==='cs'?'Havarijní pojištění':'Comprehensive Insurance'):''}
      ${car.assist?docCard(state.lang==='cs'?'Asistence':'Assistance',car.assist,car.assistWarn,state.lang==='cs'?'Asistenční služby':'Roadside Assistance'):''}
      ${car.vignette?docCard(state.lang==='cs'?'Dálniční zn.':'Vignette',car.vignette,car.vignetteWarn,state.lang==='cs'?'Dálniční známka':'Motorway vignette'):''}
      `}
    </div>

    <div class="stats-grid">
      <div class="stat-card yellow"><div class="stat-label">${t('total_spent')}</div><div class="stat-value small">${fmtMoney(total)}</div></div>
      <div class="stat-card blue"><div class="stat-label">${t('current_odo')}</div><div class="stat-value">${fmtNum(maxOdo)}</div><div class="stat-sub">km</div></div>
      <div class="stat-card" style="border-top:2px solid var(--green)"><div class="stat-label">${t('km_this_year')}</div><div class="stat-value">${fmtNum(kmThisYear)}</div><div class="stat-sub">km · ${new Date().getFullYear()}</div></div>
      <div class="stat-card green"><div class="stat-label">${t('cost_per_km')}</div><div class="stat-value small">${fmtMoney(costPerKm)}</div><div class="stat-sub">${fmtNum(kmDriven)} km</div></div>
      <div class="stat-card orange"><div class="stat-label">${t('avg_consumption')}</div><div class="stat-value small">${avgConsumption>0?fmtNum(avgConsumption,1)+' l/100km':'—'}</div></div>
      <div class="stat-card" style="border-top:2px solid var(--green)">
        <div class="stat-label">${state.lang==='cs'?'Poslední tankování':'Last refuel'}</div>
        ${lastFuel?`
          <div class="stat-value small">${fmtDate(lastFuel.date)}</div>
          <div class="stat-sub">${fmtNum(lastFuel.odo)} km · ${fmtNum(lastFuel.liters,1)} l · ${fmtMoney(lastFuel.cost)}</div>
          <div class="stat-sub" style="margin-top:2px;">${fuelTypeLabel(lastFuel.fuelTypeId)}${lastFuel.fullTank?' · <span style="color:var(--green)">'+(state.lang==='cs'?'plná nádrž':'full tank')+'</span>':''}</div>
        `:`<div class="stat-value small" style="color:var(--text3)">—</div>`}
      </div>
    </div>

    ${(()=>{
      const hasTyres = car.tyres && (car.tyres.summer||car.tyres.winter||car.tyres.allseason);
      if(!hasTyres) return '';
      const cs2=state.lang==='cs';
      // Renders one row, or two (front / rear) for a given set
      const row=(label,data)=>{
        if(!data) return '';
        const s=tyreSummary(data);
        if(!s) return '';
        // tyreSummary returns a string (same) or {front,rear} (different axles)
        if(typeof s === 'string'){
          return `<div style="display:flex;align-items:baseline;gap:10px;padding:6px 0;border-bottom:1px solid var(--border)">
            <span style="font-size:.78rem;color:var(--text2);width:100px;flex-shrink:0">${label}</span>
            <span style="font-size:.82rem;font-family:var(--font-mono);color:var(--text)">${s}</span>
          </div>`;
        }
        // Different axles — two sub-rows
        const axleRow=(axleLabel,val)=>val?`
          <div style="display:flex;align-items:baseline;gap:10px;padding:4px 0 4px 16px;border-bottom:1px solid var(--border)">
            <span style="font-size:.75rem;color:var(--text3);width:74px;flex-shrink:0">${axleLabel}</span>
            <span style="font-size:.82rem;font-family:var(--font-mono);color:var(--text)">${val}</span>
          </div>`:'';
        return `<div style="display:flex;align-items:baseline;gap:10px;padding:6px 0 2px;border-bottom:none">
            <span style="font-size:.78rem;color:var(--text2);width:100px;flex-shrink:0">${label}</span>
          </div>`
          + axleRow(cs2?'Přední':'Front', s.front)
          + axleRow(cs2?'Zadní':'Rear',  s.rear);
      };
      const rows = car.tyreAllSeason
        ? row(cs2?'Celoroční':'All-season', car.tyres.allseason)
        : [row(cs2?'Letní':'Summer', car.tyres.summer), row(cs2?'Zimní':'Winter', car.tyres.winter)].join('');
      if(!rows) return '';
      return `<div class="section-title" style="margin-top:6px">${cs2?'Pneumatiky':'Tyres'}</div>
        <div class="table-wrap" style="padding:4px 16px;margin-bottom:22px">${rows}</div>`;
    })()}

    ${car.note&&car.note.trim()?`<div class="section-title">${cs?'Poznámky':'Notes'}</div>
    <div class="table-wrap md-card"><div class="md-note">${renderMarkdown(car.note)}</div></div>`:''}

    <div class="section-title">${t('recent')}</div>
    <div class="table-wrap"><div class="table-scroll"><table>
      <thead><tr><th>${t('date')}</th><th>${t('odo')}</th><th>${t('desc')}</th><th>${t('cat')}</th><th class="td-right">${t('total_price')}</th></tr></thead>
      <tbody>${recent.length?recent.map(r=>`
        <tr>
          <td class="td-mono td-muted">${fmtDate(r.date)}</td>
          <td class="td-mono td-muted">${fmtNum(r.odo)}</td>
          <td>${esc(r.desc)}</td>
          <td><span class="cat-badge" style="background:${CAT_COLORS[r.cat]||'#555'}22;color:${CAT_COLORS[r.cat]||'#aaa'}">${esc(getCatDisplay(r.cat))}</span></td>
          <td class="td-right td-mono">${fmtMoney((r.qty||1)*(r.price||0))}</td>
        </tr>`).join(''):`<tr><td colspan="5" style="text-align:center;color:var(--text3);padding:24px">${t('no_records')}</td></tr>`}
      </tbody>
    </table></div></div>`;
}

function buildAlerts(car){
  const alerts=[];const today=new Date();today.setHours(0,0,0,0);
  function chkDate(label,date,warnDays){
    if(!date)return;
    const d=new Date(date+'T12:00:00');const diff=Math.round((d-today)/86400000);
    if(diff<0)alerts.push({level:'danger',title:label,detail:fmtDate(date)+' ('+Math.abs(diff)+' '+t('days')+')'});
    else if(diff<(warnDays||30))alerts.push({level:'warn',title:label,detail:fmtDate(date)+' ('+diff+' '+t('days')+')'});
  }
  chkDate(t('stk_expires'),car.stk,car.stkWarn);
  chkDate(t('emission_expires'),car.emission,car.emissionWarn);
  chkDate(t('insurance_expires'),car.pov,car.povWarn);
  chkDate(car.insurance?(state.lang==='cs'?'Havarijní pojištění':'Comp. insurance'):null,car.insurance,car.insuranceWarn);
  chkDate(car.assist?(state.lang==='cs'?'Asistenční služby':'Roadside assistance'):null,car.assist,car.assistWarn);
  chkDate(car.vignette?(state.lang==='cs'?'Dálniční známka':'Motorway vignette'):null,car.vignette,car.vignetteWarn);
  const maxOdo=getMaxOdo(car.id);
  if(car.oilInterval&&car.oilLastKm){
    const left=(car.oilLastKm+car.oilInterval)-maxOdo;
    if(left<=0)alerts.push({level:'danger',title:state.lang==='cs'?'Výměna oleje':'Oil change',detail:`${Math.abs(left)} km ${state.lang==='cs'?'prošlé':'overdue'}`});
    else if(left<=(car.oilWarn||1000))alerts.push({level:'warn',title:state.lang==='cs'?'Výměna oleje':'Oil change',detail:`${t('oil_due')} ${fmtNum(left)} km`});
  }
  // Gearbox oil change (automatic transmission)
  if(car.hasAutomatic&&car.gearboxOilInterval&&car.gearboxOilLastKm){
    const left=(car.gearboxOilLastKm+car.gearboxOilInterval)-maxOdo;
    const warnKm=car.gearboxOilWarn||1000;
    if(left<=0)alerts.push({level:'danger',title:state.lang==='cs'?'Výměna oleje v převodovce':'Gearbox oil change',detail:`${Math.abs(left)} km ${state.lang==='cs'?'prošlé':'overdue'}`});
    else if(left<=warnKm)alerts.push({level:'warn',title:state.lang==='cs'?'Výměna oleje v převodovce':'Gearbox oil change',detail:`${t('oil_due')} ${fmtNum(left)} km`});
  }
  // 4x4 transfer-case oil change (4x4 drive)
  if(car.has4x4&&car.xferOilInterval&&car.xferOilLastKm){
    const left=(car.xferOilLastKm+car.xferOilInterval)-maxOdo;
    const warnKm=car.xferOilWarn||1000;
    if(left<=0)alerts.push({level:'danger',title:state.lang==='cs'?'Výměna oleje ve čtyřkolce':'4×4 oil change',detail:`${Math.abs(left)} km ${state.lang==='cs'?'prošlé':'overdue'}`});
    else if(left<=warnKm)alerts.push({level:'warn',title:state.lang==='cs'?'Výměna oleje ve čtyřkolce':'4×4 oil change',detail:`${t('oil_due')} ${fmtNum(left)} km`});
  }
  state.reminders.filter(r=>r.carId===car.id).forEach(rem=>{
    if(rem.type==='km'){
      const left=(rem.lastDone||0)+(rem.interval||0)-maxOdo;
      if(left<=0)alerts.push({level:'danger',title:rem.name,detail:`${Math.abs(left)} km ${state.lang==='cs'?'prošlé':'overdue'}`});
      else if(left<=(rem.warnAt||1000))alerts.push({level:'warn',title:rem.name,detail:`${fmtNum(left)} ${t('km_left')}`});
    }else if(rem.type==='date'&&rem.date){
      const d=new Date(rem.date+'T12:00:00');const diff=Math.round((d-today)/86400000);
      if(diff<0)alerts.push({level:'danger',title:rem.name,detail:fmtDate(rem.date)});
      else if(diff<30)alerts.push({level:'warn',title:rem.name,detail:fmtDate(rem.date)+' ('+diff+' '+t('days')+')'});
    }
  });
  return alerts;
}

// ─── RECORDS PAGE ────────────────────────────────────────────
function renderRecords(){
  const el=document.getElementById('content');
  const car=getCar(state.currentCarId);
  if(!car){el.innerHTML=`<div class="empty"><div class="empty-icon">— —</div><p>${t('no_car')}</p></div>`;return;}
  const allRecs=getCarRecords(car.id);
  let recs=allRecs;
  if(state.filterCat)recs=recs.filter(r=>r.cat===state.filterCat);
  if(state.search){const q=state.search.toLowerCase();recs=recs.filter(r=>r.desc.toLowerCase().includes(q)||getCatDisplay(r.cat).toLowerCase().includes(q)||(r.note||'').toLowerCase().includes(q));}
  recs=[...recs].sort((a,b)=>{
    let av=a[state.sortField],bv=b[state.sortField];
    if(state.sortField==='total'){av=(a.qty||1)*(a.price||0);bv=(b.qty||1)*(b.price||0);}
    if(av<bv)return-state.sortDir;if(av>bv)return state.sortDir;return 0;
  });
  const total=recs.length;const pages=Math.ceil(total/state.pageSize)||1;
  state.page=Math.min(state.page,pages);
  const paged=recs.slice((state.page-1)*state.pageSize,state.page*state.pageSize);
  const cats=[...new Set(allRecs.map(r=>r.cat))];
  const sa=f=>state.sortField===f?(state.sortDir>0?'↑':'↓'):'';
  const cs=state.lang==='cs';

  // Stat cards — computed over ALL records (no filter)
  const totalCost=allRecs.reduce((s,r)=>s+(r.qty||1)*(r.price||0),0);
  const maxRec=allRecs.filter(r=>r.cat!=='Nákup vozidla').reduce((m,r)=>{const v=(r.qty||1)*(r.price||0);return v>m.v?{v,r}:m},{v:0,r:null});
  const lastRec=[...allRecs].sort((a,b)=>(b.date||'').localeCompare(a.date||''))[0];
  const topCatMap={};allRecs.forEach(r=>{const v=(r.qty||1)*(r.price||0);topCatMap[r.cat]=(topCatMap[r.cat]||0)+v;});
  const topCat=Object.entries(topCatMap).sort((a,b)=>b[1]-a[1])[0];

  el.innerHTML=`
  <div class="records-layout">
  <div class="records-master">
    <div class="stats-grid" style="margin-bottom:18px;">
      <div class="stat-card yellow" title="${cs?'Součet všech servisních výdajů (bez paliva)':'Sum of all service expenses (excl. fuel)'}">
        <div class="stat-label">${cs?'Celkem za záznamy':'Total (records)'}</div>
        <div class="stat-value small">${fmtMoney(totalCost)}</div>
        <div class="stat-sub">${cs?'Bez paliva':'Excl. fuel'}</div>
      </div>
      <div class="stat-card blue" title="${cs?'Celkový počet servisních záznamů pro toto vozidlo':'Total number of service records for this vehicle'}">
        <div class="stat-label">${cs?'Počet záznamů':'Record count'}</div>
        <div class="stat-value">${allRecs.length}</div>
        <div class="stat-sub">${cs?'Celkem položek':'Total items'}</div>
      </div>
      <div class="stat-card red" title="${cs?'Nejvyšší jednorázový výdaj v historii záznamů':'Highest single expense in records history'}">
        <div class="stat-label">${cs?'Nejvyšší výdaj':'Highest expense'}</div>
        <div class="stat-value small">${maxRec.r?fmtMoney(maxRec.v):'—'}</div>
        <div class="stat-sub" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:140px;">${maxRec.r?esc(maxRec.r.desc):''}</div>
      </div>
      <div class="stat-card" style="border-top:2px solid var(--blue)" title="${cs?'Datum a stav tachometru posledního servisního záznamu':'Date and odometer of the most recent service record'}">
        <div class="stat-label">${cs?'Poslední záznam':'Last record'}</div>
        <div class="stat-value small">${lastRec?fmtDate(lastRec.date):'—'}</div>
        <div class="stat-sub">${lastRec&&lastRec.odo?fmtNum(lastRec.odo)+' km':''}</div>
      </div>
      <div class="stat-card" style="border-top:2px solid var(--accent)" title="${cs?'Kategorie s nejvyššími celkovými výdaji':'Category with the highest total spend'}">
        <div class="stat-label">${cs?'Nejčastější kategorie':'Top category'}</div>
        <div class="stat-value small" style="font-size:.9rem;">${topCat?esc(getCatDisplay(topCat[0])):'—'}</div>
        <div class="stat-sub">${topCat?fmtMoney(topCat[1]):''}</div>
      </div>
    </div>

    <div class="table-wrap">
    <div class="table-header">
      <span class="table-header-title">${t('records')} <span style="color:var(--text3);font-size:.8rem;">(${total})</span></span>
      <input class="search-input" placeholder="${t('search_placeholder')}" value="${esc(state.search||'')}" data-oninput="setRecordsSearch">
      <select class="filter-select" data-onchange="setFilterCat">
        <option value="">${t('all_cats')}</option>
        ${cats.map(c=>`<option value="${esc(c)}" ${state.filterCat===c?'selected':''}>${esc(getCatDisplay(c))}</option>`).join('')}
      </select>
    </div>
    <div class="table-scroll"><table><thead><tr>
      <th data-action="sortBy" data-col="date">${t('date')} ${sa('date')}</th>
      <th class="col-odo" data-action="sortBy" data-col="odo">${t('odo')} ${sa('odo')}</th>
      <th data-action="sortBy" data-col="desc">${t('desc')} ${sa('desc')}</th>
      <th data-action="sortBy" data-col="cat">${t('cat')} ${sa('cat')}</th>
      <th class="td-right col-qty" data-action="sortBy" data-col="qty">${t('qty')} ${sa('qty')}</th>
      <th class="td-right col-uprice" data-action="sortBy" data-col="price">${t('unit_price')} ${sa('price')}</th>
      <th class="td-right" data-action="sortBy" data-col="total">${t('total_price')} ${sa('total')}</th>
      <th></th>
    </tr></thead><tbody>
    ${paged.length?paged.map(r=>{
      const sid=safeId(r.id);
      return `<tr data-rid="${esc(r.id)}" data-action="selectRecord" data-id="${sid}" class="${state.selectedRecordId===r.id?'record-selected':''}">
      <td class="td-mono td-muted">${fmtDate(r.date)}</td>
      <td class="td-mono td-muted col-odo">${fmtNum(r.odo)}</td>
      <td>${esc(r.desc)}${r.note?`<br><small style="color:var(--text3)">${esc(r.note)}</small>`:''}</td>
      <td><span class="cat-badge" style="background:${CAT_COLORS[r.cat]||'#555'}22;color:${CAT_COLORS[r.cat]||'#aaa'}">${esc(getCatDisplay(r.cat))}</span></td>
      <td class="td-right td-mono col-qty">${fmtNum(r.qty,r.qty%1?2:0)}</td>
      <td class="td-right td-mono col-uprice">${fmtMoney(r.price)}</td>
      <td class="td-right td-mono">${fmtMoney((r.qty||1)*(r.price||0))}</td>
      <td><div class="row-actions">
        <button class="row-btn" data-action="selectRecord" data-id="${sid}" data-stop-propagation="1" title="${state.lang==='cs'?'Upravit záznam':'Edit record'}"><span class="edit-icon">✏</span></button>
        <button class="row-btn del" data-action="deleteRecord" data-id="${sid}" title="${state.lang==='cs'?'Smazat záznam':'Delete record'}">✕</button>
      </div></td>
    </tr>`;
    }).join(''):`<tr><td colspan="8"><div style="text-align:center;padding:32px 20px;color:var(--text3)">
      <div style="margin-bottom:12px">${t('no_records')}</div>
      <button class="btn btn-primary" data-action="openRecordModal">${cs?'Přidat první záznam':'Add first record'}</button>
    </div></td></tr>`}
    </tbody></table></div>
    <div class="pagination"><span class="flex1">${t('total_records')}: ${total}</span>
      <button class="page-btn" data-action="changePage" data-dir="-1" ${state.page<=1?'disabled':''}>‹</button>
      <span>${state.page} / ${pages}</span>
      <button class="page-btn" data-action="changePage" data-dir="1" ${state.page>=pages?'disabled':''}>›</button>
    </div>
  </div>
  </div>
  <div class="records-detail" id="records-detail"></div>
  </div>`;
  if(state.selectedRecordId) renderRecordDetail();
}
function sortBy(f){if(state.sortField===f)state.sortDir*=-1;else{state.sortField=f;state.sortDir=-1;}renderRecords();}
function changePage(d){state.page+=d;renderRecords();}

// ─── RECORDS DETAIL PANEL ───────────────────────────────────────────
function selectRecord(id){
  // On narrow screens keep using the modal; on wide screens use the inline panel
  if(window.innerWidth<1200){openRecordModal(id);return;}
  state.selectedRecordId=id;
  document.querySelectorAll('.records-master tbody tr').forEach(tr=>{
    tr.classList.toggle('record-selected',tr.dataset.rid===id);
  });
  renderRecordDetail();
}

function closeRecordDetail(){
  state.selectedRecordId=null;
  document.querySelectorAll('.records-master tbody tr').forEach(tr=>tr.classList.remove('record-selected'));
  const panel=document.getElementById('records-detail');
  if(panel) panel.innerHTML=recordDetailEmptyHtml();
}

function recordDetailEmptyHtml(){
  const cs=state.lang==='cs';
  return`<div class="records-detail-empty">
    <div class="records-detail-empty-icon">←</div>
    <div style="font-size:.9rem;color:var(--text2)">${cs?'Vyberte záznam ze seznamu':'Select a record from the list'}</div>
    <div style="font-size:.78rem">${cs?'Klikněte na řádek pro detail a editaci':'Click a row to view details and edit'}</div>
  </div>`;
}

function renderRecordDetail(){
  const panel=document.getElementById('records-detail');
  if(!panel) return;
  const id=state.selectedRecordId;
  if(!id){panel.innerHTML=recordDetailEmptyHtml();return;}
  const rec=state.records.find(r=>r.id===id);
  if(!rec){state.selectedRecordId=null;panel.innerHTML=recordDetailEmptyHtml();return;}
  const cs=state.lang==='cs';
  panel.innerHTML=`
    <div class="records-detail-head">
      <div class="records-detail-title">${cs?'Detail záznamu':'Record detail'}</div>
      <button class="modal-close" data-action="closeRecordDetail" title="${cs?'Zavřít':'Close'}">&#x2715;</button>
    </div>
    <div class="records-detail-body">
      <div class="form-grid">
        <div class="form-group">
          <label class="form-label">${t('date')}</label>
          <div class="date-triple" id="ri-date-wrap">
            <input type="number" class="dt-d" id="ri-date-d" placeholder="DD" min="1" max="31">
            <span class="dt-sep">.</span>
            <input type="number" class="dt-m" id="ri-date-m" placeholder="MM" min="1" max="12">
            <span class="dt-sep">.</span>
            <input type="number" class="dt-y" id="ri-date-y" placeholder="RRRR" min="1900" max="2099">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">${t('odo')}</label>
          <input type="number" class="form-input" id="ri-odo">
        </div>
        <div class="form-group full">
          <label class="form-label required">${t('desc')}</label>
          <input type="text" class="form-input" id="ri-desc" maxlength="200">
        </div>
        <div class="form-group full">
          <label class="form-label required">${t('cat')}</label>
          <select class="form-select" id="ri-cat">
            ${CATEGORIES[state.lang].map((c,i)=>`<option value="${CATEGORIES.cs[i]}">${c}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label required">${t('qty')}</label>
          <input type="number" class="form-input" id="ri-qty" step="0.01" min="0.01">
        </div>
        <div class="form-group">
          <label class="form-label">${t('unit_price')}</label>
          <input type="number" class="form-input" id="ri-price" step="0.01">
        </div>
        <div class="form-group full">
          <label class="form-label">${cs?'Poznámka':'Note'}</label>
          <textarea class="form-textarea" id="ri-note" maxlength="2000"></textarea>
        </div>
      </div>
      <div id="ri-errors" style="margin-top:10px"></div>
    </div>
    <div class="records-detail-foot">
      <button class="btn btn-danger" data-action="deleteRecord" data-id="${safeId(rec.id)}" style="margin-right:auto">${cs?'Smazat':'Delete'}</button>
      <button class="btn btn-ghost" data-action="closeRecordDetail">${cs?'Zrušit':'Cancel'}</button>
      <button class="btn btn-primary" data-action="saveRecordInline">${t('save')}</button>
    </div>`;
  // Fill values after DOM is ready (avoids HTML-escaping issues)
  setDateTriple('ri-date',rec.date||'');
  document.getElementById('ri-odo').value=rec.odo||'';
  document.getElementById('ri-desc').value=rec.desc||'';
  const catSel=document.getElementById('ri-cat');
  if(catSel) catSel.value=rec.cat||'';
  document.getElementById('ri-qty').value=rec.qty??1;
  document.getElementById('ri-price').value=rec.price??'';
  document.getElementById('ri-note').value=rec.note||'';
  initDateTripleNav('ri-date');
}

function saveRecordInline(){
  const errors=[];
  const date=getDateTriple('ri-date');
  const odo=parseFloat(document.getElementById('ri-odo').value)||0;
  const desc=document.getElementById('ri-desc').value.trim();
  const cat=document.getElementById('ri-cat').value;
  const qty=parseFloat(document.getElementById('ri-qty').value);
  const price=parseFloat(document.getElementById('ri-price').value)||0;
  const note=document.getElementById('ri-note').value.trim();
  if(!date)errors.push(t('date')+': neplatné nebo neúpolné datum');
  if(!desc)errors.push(t('desc')+': '+t('required_field'));
  if(!cat)errors.push(t('cat')+': '+(state.lang==='cs'?'vyberte kategorii':'please select a category'));
  if(isNaN(qty)||qty<=0)errors.push(t('qty')+': '+t('required_field'));
  if(errors.length){document.getElementById('ri-errors').innerHTML=errors.map(e=>`<div class="form-error">${e}</div>`).join('');return;}
  const id=state.selectedRecordId;
  const idx=state.records.findIndex(r=>r.id===id);
  if(idx<0) return;
  state.records[idx]={...state.records[idx],date,odo,desc,cat,qty,price,note,updatedAt:new Date().toISOString()};
  saveData();
  showToast(t('save'),'success');
  renderRecords(); // re-renders list; calls renderRecordDetail() at end because selectedRecordId is still set
}

// ─── FUEL PAGE ───────────────────────────────────────────────
function renderFuelPage(){
  const el=document.getElementById('content');
  const car=getCar(state.currentCarId);
  if(!car){el.innerHTML=`<div class="empty"><div class="empty-icon">— —</div><p>${t('no_car')}</p></div>`;return;}

  let fuels=[...getCarFuels(car.id)];
  if(state.fuelSearch){const q=state.fuelSearch.toLowerCase();fuels=fuels.filter(f=>fuelTypeLabel(f.fuelTypeId).toLowerCase().includes(q)||(f.note||'').toLowerCase().includes(q));}
  fuels.sort((a,b)=>{
    let av=a[state.fuelSortField],bv=b[state.fuelSortField];
    if(state.fuelSortField==='ppl'&&a.liters>0&&b.liters>0){av=a.cost/a.liters;bv=b.cost/b.liters;}
    if(av<bv)return-state.fuelSortDir;if(av>bv)return state.fuelSortDir;return 0;
  });

  // Consumption — shared helper (same calculation as Analytics)
  const consumptions=calcConsumptions(car.id);
  const avgC=avgConsumptionVal(car.id);
  const totalLiters=getTotalLiters(car.id);
  const totalFuelCost=getTotalFuelCost(car.id);
  const ppl=totalLiters>0?totalFuelCost/totalLiters:0;

  const total=fuels.length;const pages=Math.ceil(total/state.pageSize)||1;
  state.fuelPage=Math.min(state.fuelPage,pages);
  const paged=fuels.slice((state.fuelPage-1)*state.pageSize,state.fuelPage*state.pageSize);
  const sa=f=>state.fuelSortField===f?(state.fuelSortDir>0?'↑':'↓'):'';

  el.innerHTML=`
    <div class="fuel-stats">
      <div class="stat-card green"><div class="stat-label">${t('total_fueled')}</div><div class="stat-value">${fmtNum(totalLiters,1)}</div><div class="stat-sub">litrů</div></div>
      <div class="stat-card yellow"><div class="stat-label">${t('total_fuel_cost')}</div><div class="stat-value small">${fmtMoney(totalFuelCost)}</div></div>
      <div class="stat-card blue"><div class="stat-label">${t('price_per_liter')}</div><div class="stat-value small">${ppl>0?fmtNum(ppl,2)+' Kč/l':'—'}</div></div>
      <div class="stat-card orange"><div class="stat-label">${t('avg_consumption')}</div><div class="stat-value small">${avgC>0?fmtNum(avgC,1)+' l/100km':'—'}</div><div class="stat-sub">${consumptions.length} ${state.lang==='cs'?'měření':'measurements'}</div></div>
    </div>
    <div class="table-wrap">
      <div class="table-header">
        <span class="table-header-title">${t('fuel_log')} <span style="color:var(--text3);font-size:.8rem;">(${total})</span></span>
        <input class="search-input" placeholder="${t('search_placeholder')}" value="${esc(state.fuelSearch||'')}" data-oninput="setFuelSearch">
        <button class="btn btn-fuel" data-action="openFuelModal" style="padding:5px 12px;" title="${state.lang==='cs'?'Přidat nové tankování':'Add new fuel entry'}">${state.lang==='cs'?'Nové tankování':'New fuel entry'}</button>
      </div>
      <div class="table-scroll"><table><thead><tr>
        <th data-action="fuelSortBy" data-col="date">${t('date')} ${sa('date')}</th>
        <th data-action="fuelSortBy" data-col="odo">${t('odo')} ${sa('odo')}</th>
        <th>${t('fuel_type')}</th>
        <th class="td-right" data-action="fuelSortBy" data-col="liters">${t('liters')} ${sa('liters')}</th>
        <th class="td-right" data-action="fuelSortBy" data-col="cost">${t('total_price')} ${sa('cost')}</th>
        <th class="td-right" data-action="fuelSortBy" data-col="ppl">${t('price_per_liter')} ${sa('ppl')}</th>
        <th>${t('full_tank')}</th>
        <th>${t('consumption')}</th>
        <th></th>
      </tr></thead><tbody>
      ${paged.length?paged.map(f=>{
        const ppl=f.liters>0?f.cost/f.liters:0;
        const cons=consumptions.find(c=>c.odo===f.odo);
        const fid=safeId(f.id);
        return`<tr>
          <td class="td-mono td-muted">${fmtDate(f.date)}</td>
          <td class="td-mono td-muted">${fmtNum(f.odo)}</td>
          <td><span class="fuel-badge">${esc(fuelTypeLabel(f.fuelTypeId))}</span></td>
          <td class="td-right td-mono">${fmtNum(f.liters,2)} l</td>
          <td class="td-right td-mono">${fmtMoney(f.cost)}</td>
          <td class="td-right td-mono">${ppl>0?fmtNum(ppl,2)+' Kč/l':'—'}</td>
          <td>${f.fullTank?'<span class="full-tank-dot"></span>':'<span class="partial-tank-dot"></span>'}</td>
          <td class="td-mono" style="color:${cons?'var(--text2)':'var(--text3)'}">${cons?fmtNum(cons.val,1)+' l/100km':'—'}</td>
          <td><div class="row-actions">
            <button class="row-btn" data-action="openFuelModal" data-id="${fid}" title="${state.lang==='cs'?'Upravit tankování':'Edit fuel entry'}"><span class="edit-icon">✏</span></button>
            <button class="row-btn del" data-action="deleteFuel" data-id="${fid}" title="${state.lang==='cs'?'Smazat tankování':'Delete fuel entry'}">✕</button>
          </div></td>
        </tr>`;}).join(''):`<tr><td colspan="9"><div style="text-align:center;padding:32px 20px;color:var(--text3)">
          <div style="margin-bottom:12px">${t('no_records')}</div>
          <button class="btn btn-fuel" data-action="openFuelModal">${cs?'Nahrát první tankování':'Add first fuel entry'}</button>
        </div></td></tr>`}
      </tbody></table></div>
      <div class="pagination"><span class="flex1">${total} ${state.lang==='cs'?'záznamů':'records'}</span>
        <button class="page-btn" data-action="changeFuelPage" data-dir="-1" ${state.fuelPage<=1?'disabled':''}>‹</button>
        <span>${state.fuelPage} / ${pages}</span>
        <button class="page-btn" data-action="changeFuelPage" data-dir="1" ${state.fuelPage>=pages?'disabled':''}>›</button>
      </div>
    </div>`;
}
function fuelSortBy(f){if(state.fuelSortField===f)state.fuelSortDir*=-1;else{state.fuelSortField=f;state.fuelSortDir=-1;}renderFuelPage();}
function changeFuelPage(d){state.fuelPage+=d;renderFuelPage();}

// ─── ANALYTICS ───────────────────────────────────────────────
function renderAnalytics(){
  const el=document.getElementById('content');
  const cs=state.lang==='cs';

  // Vehicle picker
  const allActiveCars=state.cars.filter(c=>!isCarArchived(c));
  if(!allActiveCars.length&&!state.cars.length){
    el.innerHTML=`<div class="empty"><div class="empty-icon">— —</div><p>${t('no_car')}</p></div>`;return;
  }
  // Normalize analyticsCarId
  if(state.analyticsCarId&&state.analyticsCarId!=='__all__'&&!getCar(state.analyticsCarId)) state.analyticsCarId=null;
  const selectedCars=state.analyticsCarId==='__all__'
    ?state.cars
    :state.analyticsCarId?[getCar(state.analyticsCarId)].filter(Boolean):allActiveCars;

  // Tab bar — prepended before the content; Compare tab shown only when there are ≥2 cars in total.
  const canCompare=state.cars.length>=2;
  const tab=state.analyticsTab||'overview';
  const tabBarHtml=`<div class="analytics-tabs">
    <button class="analytics-tab${tab==='overview'?' active':''}" data-action="setAnalyticsTab" data-tab="overview">${cs?'Přehled':'Overview'}</button>
    ${canCompare?`<button class="analytics-tab${tab==='compare'?' active':''}" data-action="setAnalyticsTab" data-tab="compare">${cs?'Porovnání':'Compare'}</button>`:''}
  </div>`;

  // Route to the correct content variant
  if(tab==='compare'&&canCompare){
    renderAnalyticsCompareContent(el, tabBarHtml, cs);
    return;
  }

  // Aggregate data across the selected vehicles
  const recs=selectedCars.flatMap(c=>getCarRecords(c.id));
  const fuels=selectedCars.flatMap(c=>getCarFuels(c.id));
  if(!recs.length&&!fuels.length){
    el.innerHTML=tabBarHtml+`<div class="empty"><div class="empty-icon">— —</div><p>${t('no_records')}</p><div style="display:flex;gap:10px;justify-content:center;margin-top:16px;"><button class="btn btn-ghost" data-action="openRecordModal">${cs?'Přidat záznam':'Add record'}</button><button class="btn btn-fuel" data-action="openFuelModal">${cs?'Přidat tankování':'Add fuel entry'}</button></div></div>`;return;
  }

  // Calculations — aggregated across the selected vehicles
  const purchaseCost=selectedCars.reduce((s,c)=>s+getPurchaseCost(c.id),0);
  const serviceCost=selectedCars.reduce((s,c)=>s+getServiceCost(c.id),0);
  const fuelCost=selectedCars.reduce((s,c)=>s+getTotalFuelCost(c.id),0);
  const total=purchaseCost+serviceCost+fuelCost;
  const totalWithoutPurchase=serviceCost+fuelCost;
  // km — exact for a single car, summed for multiple
  const kmDriven=selectedCars.reduce((s,c)=>s+getKmDriven(c.id),0);
  const kmThisYear=selectedCars.reduce((s,c)=>s+getKmThisYear(c.id),0);
  const totalLiters=selectedCars.reduce((s,c)=>s+getTotalLiters(c.id),0);
  // Average price per litre
  const avgPricePerLiter=totalLiters>0?fuelCost/totalLiters:0;
  // Average consumption — exact full-tank method for a single car, weighted average for multiple
  const singleCarId=(state.analyticsCarId&&state.analyticsCarId!=='__all__')?state.analyticsCarId:null;
  const consumptions=singleCarId?calcConsumptions(singleCarId):[];
  const avgC=weightedConsumption(singleCarId?consumptions:selectedCars.flatMap(c=>calcConsumptions(c.id)));

  // Monthly data
  // Monthly service (excluding vehicle purchase)
  const byMonthService={};
  recs.filter(r=>r.cat!=='Nákup vozidla').forEach(r=>{if(!r.date)return;const m=r.date.slice(0,7);byMonthService[m]=(byMonthService[m]||0)+(r.qty||1)*(r.price||0);});
  // Monthly fuel
  const byMonthFuel={};
  fuels.forEach(f=>{if(!f.date)return;const m=f.date.slice(0,7);byMonthFuel[m]=(byMonthFuel[m]||0)+(f.cost||0);});
  // Monthly total = service + fuel (EXCLUDING vehicle purchase) — used both for chart scaling and the visible sum
  const byMonthAll={};
  Object.keys({...byMonthService,...byMonthFuel}).forEach(m=>{
    byMonthAll[m]=(byMonthService[m]||0)+(byMonthFuel[m]||0);
  });

  const months=Object.keys(byMonthAll).sort().slice(-12);
  const maxMonth=Math.max(...months.map(m=>byMonthAll[m]),1);
  const visibleTotal=months.reduce((s,m)=>s+(byMonthAll[m]||0),0);

  // Unique months for averages
  const allMonths=new Set([...Object.keys(byMonthService),...Object.keys(byMonthFuel)]);
  const monthCount=allMonths.size||1;
  const avgServicePerMonth=serviceCost/monthCount;
  const avgFuelPerMonth=fuelCost/monthCount;

  // Categories (excluding vehicle purchase — shown separately)
  const byCat={};
  recs.filter(r=>r.cat!=='Nákup vozidla').forEach(r=>{const c=r.cat||'Ostatní';byCat[c]=(byCat[c]||0)+(r.qty||1)*(r.price||0);});
  if(fuels.length){const fk=cs?'Palivo':'Fuel';byCat[fk]=(byCat[fk]||0)+fuelCost;}
  const sortedCats=Object.entries(byCat).sort((a,b)=>b[1]-a[1]);
  const maxCat=sortedCats[0]?.[1]||1;

  el.innerHTML=tabBarHtml+`
    <div class="two-col">
      <div>
        <div class="section-title">${t('spending_by_cat')}</div>
        <div class="chart-wrap"><div class="cat-chart">
          ${sortedCats.map(([cat,val])=>`<div class="cat-row">
            <span class="cat-row-name" title="${esc(getCatDisplay(cat))}">${esc(getCatDisplay(cat))}</span>
            <div class="cat-bar-wrap"><div class="cat-bar-fill" style="width:${(val/maxCat*100).toFixed(1)}%;background:${CAT_COLORS[cat]||'var(--blue)'}"></div></div>
            <span class="cat-row-val">${fmtMoney(val)}</span>
          </div>`).join('')}
        </div></div>
      </div>
      <div>
        <div class="section-title">${t('monthly_spending')}</div>
        <div class="chart-wrap">
          <div class="bar-chart-header">
            <div class="bar-chart-legend">
              <span class="bar-chart-leg"><span style="width:10px;height:10px;border-radius:2px;background:var(--red);opacity:.85;display:inline-block"></span>${cs?'Servis':'Service'}</span>
              <span class="bar-chart-leg"><span style="width:10px;height:10px;border-radius:2px;background:var(--accent);opacity:.85;display:inline-block"></span>${cs?'Palivo':'Fuel'}</span>
              <span class="bar-chart-leg"><span style="width:16px;border-top:1.5px dashed var(--accent);opacity:.5;display:inline-block"></span>${cs?'Průměr':'Avg'}</span>
            </div>
            <span class="bar-chart-total">${cs?'Servis+palivo (12m)':'Service+fuel (12m)'}: ${fmtMoney(visibleTotal)}</span>
          </div>
          ${(()=>{
            if(!months.length) return '<div style="padding:32px;text-align:center;color:var(--text3)">'+t('no_records')+'</div>';

            // Auto-scale: nice round ceiling
            const niceMax=(v)=>{
              if(v<=0) return 1000;
              const mag=Math.pow(10,Math.floor(Math.log10(v)));
              const steps=[1,2,2.5,5,10];
              for(const s of steps){ const c=Math.ceil(v/(mag*s))*mag*s; if(c/v>=1.0&&c/v<=1.6) return c; }
              return Math.ceil(v/mag)*mag;
            };
            const chartMax=niceMax(maxMonth);
            const tickCount=4;
            const ticks=Array.from({length:tickCount+1},(_,i)=>Math.round(chartMax/tickCount*i));
            const fmtTick=v=>v>=1000?(v/1000).toFixed(v%1000===0?0:1)+'k':String(v);

            // Average (excl purchase)
            const avgPerMonth=monthCount>0?Math.round((serviceCost+fuelCost)/monthCount):0;
            // Scale avgPct for absolute positioning in 150px container vs 128px grid area
            const avgPct=(avgPerMonth/chartMax*(150-22)/150*100).toFixed(1);

            const gridHtml=ticks.slice(1).reverse().map(()=>'<div class="bar-chart-gridline"></div>').join('');
            const yHtml=ticks.slice().reverse().map(v=>'<div class="bar-chart-ylabel">'+fmtTick(v)+'</div>').join('');

            const barsHtml=months.map(m=>{
              const sv=byMonthService[m]||0;
              const fv=byMonthFuel[m]||0;
              const tot=byMonthAll[m]||0;
              const barPct=(tot/chartMax*100).toFixed(1);
              const sPct=tot>0?(sv/tot*100).toFixed(1):0;
              const fPct=tot>0?(fv/tot*100).toFixed(1):0;
              const monthRecs=recs.filter(r=>r.date?.slice(0,7)===m&&r.cat!=='Nákup vozidla');
              const topItems=[...monthRecs].sort((a,b)=>(b.qty||1)*(b.price||0)-(a.qty||1)*(a.price||0)).slice(0,3);
              const itemLines=topItems.map(r=>'&nbsp;· '+esc(r.desc.length>24?r.desc.slice(0,24)+'…':r.desc)+': '+fmtMoney((r.qty||1)*(r.price||0))).join('<br>');
              const tip='<strong>'+m.slice(5,7)+'/'+m.slice(0,4)+':&nbsp;'+fmtMoney(tot)+'</strong><br>'
                +(sv>0?'<span style="color:var(--red)">'+(cs?'Servis':'Service')+': '+fmtMoney(sv)+'</span><br>'+(itemLines?itemLines+'<br>':''):'')
                +(fv>0?'<span style="color:var(--accent)">'+(cs?'Palivo':'Fuel')+': '+fmtMoney(fv)+'</span>':'');
              return '<div class="bar-col" data-action="toggleChartTooltip">'
                +'<div class="bar-tooltip">'+tip+'</div>'
                +'<div class="bar-stack" style="height:'+barPct+'%;width:100%">'
                +(sv>0?'<div class="bar-segment" style="height:'+sPct+'%;background:var(--red);opacity:.82"></div>':'')
                +(fv>0?'<div class="bar-segment" style="height:'+fPct+'%;background:var(--accent);opacity:.85"></div>':'')
                +'</div>'
                +'<span class="bar-label">'+m.slice(5,7)+'/'+m.slice(2,4)+'</span>'
                +'</div>';
            }).join('');

            return '<div class="bar-chart-outer">'
              +'<div class="bar-chart-yaxis">'+yHtml+'</div>'
              +'<div class="bar-chart-inner">'
              +'<div class="bar-chart-gridlines">'+gridHtml+'</div>'
              +'<div class="bar-chart-avgline" style="bottom:calc(22px + '+avgPct+'%)">'
              +'<span class="bar-chart-avglabel">⌀&nbsp;'+fmtTick(avgPerMonth)+(cs?'/m':'/mo')+'</span>'
              +'</div>'
              +'<div class="bar-chart">'+barsHtml+'</div>'
              +'</div>'
              +'</div>';
          })()}
        </div>
      </div>
    </div>

    <div class="section-title" style="margin-top:26px">${singleCarId?(cs?'Vozidlo':'Vehicle'):(cs?'Vozidla':'Vehicles')}</div>
    <div class="stats-grid" style="margin-bottom:26px">
      ${singleCarId?`<div class="stat-card blue" title="${cs?'Aktuální stav tachometru':'Current odometer reading'}">
        <div class="stat-label">${cs?'Stav tachometru':'Odometer'}</div>
        <div class="stat-value small">${fmtNum(getMaxOdo(singleCarId))}</div>
        <div class="stat-sub">km</div>
      </div>`:``}
      ${!singleCarId?`<div class="stat-card blue" title="${cs?'Počet vozidel zahrnutých do výpočtu':'Number of vehicles included in the calculation'}">
        <div class="stat-label">${cs?'Vozidel':'Vehicles'}</div>
        <div class="stat-value small">${selectedCars.length}</div>
        <div class="stat-sub">${cs?'Ve výběru':'Selected'}</div>
      </div>`:``}
      <div class="stat-card" style="border-top:2px solid var(--blue)" title="${cs?'Celkový počet km ujetých od počátečního stavu tachometru':'Total km driven since starting odometer'}">
        <div class="stat-label">${cs?'Celkem ujeto':'Total driven'}</div>
        <div class="stat-value small">${fmtNum(kmDriven)}</div>
        <div class="stat-sub">km${!singleCarId?` · ${cs?'suma':'sum'}`:''}</div>
      </div>
      <div class="stat-card" style="border-top:2px solid var(--green)" title="${cs?'Počet km ujetých v aktuálním kalendářním roce':'Kilometres driven in the current calendar year'}">
        <div class="stat-label">${t('km_this_year')}</div>
        <div class="stat-value small">${fmtNum(kmThisYear)}</div>
        <div class="stat-sub">km · ${new Date().getFullYear()}${!singleCarId?` · ${cs?'suma':'sum'}`:''}</div>
      </div>
      <div class="stat-card" style="border-top:2px solid var(--amber)" title="${cs?'Průměrný roční nájezd: celkem ujeto ÷ počet let (aktivní měsíce ÷ 12)':'Average annual mileage: total km ÷ years (active months ÷ 12)'}">
        <div class="stat-label">${cs?'Průměr km / rok':'Avg km / year'}</div>
        <div class="stat-value small">${fmtNum(monthCount>0?Math.round(kmDriven/(monthCount/12)):0)}</div>
        <div class="stat-sub">km</div>
      </div>
    </div>

    <div class="section-title">${cs?'Náklady':'Costs'}</div>
    <div class="stats-grid" style="margin-bottom:26px">
      <div class="stat-card yellow" title="${cs?'Součet všech výdajů: servis + palivo + nákup vozidla':'Sum of all expenses: service + fuel + vehicle purchase'}">
        <div class="stat-label">${t('total_spent')}</div>
        <div class="stat-value small">${fmtMoney(total)}</div>
        <div class="stat-sub">${cs?'Vč. nákupu vozidla':'Incl. vehicle purchase'}</div>
      </div>
      ${purchaseCost>0?`<div class="stat-card" style="border-top:2px solid var(--accent2)" title="${cs?'Pořizovací cena vozidla (kategorie Nákup vozidla)':'Vehicle purchase price (category Vehicle purchase)'}">
        <div class="stat-label">${cs?'Nákup vozidla':'Vehicle purchase'}</div>
        <div class="stat-value small">${fmtMoney(purchaseCost)}</div>
        <div class="stat-sub">${cs?'Pořizovací cena':'Acquisition cost'}</div>
      </div>`:''}

      <div class="stat-card green" title="${cs?'Cena za ujetý km bez nákupu vozidla: (servis + palivo) ÷ km':'Cost per driven km excl. vehicle purchase: (service + fuel) ÷ km'}">
        <div class="stat-label">${t('cost_per_km')}</div>
        <div class="stat-value small">${fmtMoney(kmDriven>0?totalWithoutPurchase/kmDriven:0)}</div>
        <div class="stat-sub">${fmtNum(kmDriven)} km${singleCarId?` · ${cs?'bez nákupu':'excl. purchase'}`:` · ${cs?'suma km':'total km'}`}</div>
      </div>
      <div class="stat-card blue" title="${cs?'Průměrné celkové výdaje (servis + palivo + nákup) za kalendářní měsíc':'Average total expenses (service + fuel + purchase) per calendar month'}">
        <div class="stat-label">${cs?'Průměr / měsíc':'Avg / month'}</div>
        <div class="stat-value small">${fmtMoney(monthCount?total/monthCount:0)}</div>
        <div class="stat-sub">${cs?'Vč. nákupu vozidla':'Incl. vehicle purchase'}</div>
      </div>
    </div>

    <div class="section-title">${cs?'Servis':'Service'}</div>
    <div class="stats-grid" style="margin-bottom:26px">
      <div class="stat-card" style="border-top:2px solid var(--red)" title="${cs?'Celkové náklady na servis a opravy (bez nákupu vozidla a paliva)':'Total service and repair costs (excl. vehicle purchase and fuel)'}">
        <div class="stat-label">${cs?'Celkem servis':'Total service'}</div>
        <div class="stat-value small">${fmtMoney(serviceCost)}</div>
        <div class="stat-sub">${cs?'Bez nákupu a paliva':'Excl. purchase & fuel'}</div>
      </div>
      <div class="stat-card" style="border-top:2px solid var(--blue)" title="${cs?'Průměrné náklady na servis (bez nákupu vozidla a paliva) za kalendářní měsíc':'Average service costs per calendar month'}">
        <div class="stat-label">${cs?'Servis / měsíc':'Service / month'}</div>
        <div class="stat-value small">${fmtMoney(avgServicePerMonth)}</div>
        <div class="stat-sub">${cs?'Průměr bez paliva':'Avg excl. fuel'}</div>
      </div>
      <div class="stat-card" style="border-top:2px solid var(--red)" title="${cs?'Náklady na servis vztažené na ujetý km: servis ÷ km':'Service cost per driven km: service ÷ km'}">
        <div class="stat-label">${cs?'Servis za km':'Service cost/km'}</div>
        <div class="stat-value small">${fmtMoney(kmDriven>0?serviceCost/kmDriven:0)}</div>
        <div class="stat-sub">${cs?'Servis ÷ km':'Service ÷ km'}</div>
      </div>
    </div>

    <div class="section-title">${cs?'Palivo':'Fuel'}</div>
    <div class="stats-grid" style="margin-bottom:0">
      <div class="stat-card" style="border-top:2px solid var(--accent)" title="${cs?'Celkové náklady na palivo':'Total fuel costs'}">
        <div class="stat-label">${cs?'Celkem palivo':'Total fuel'}</div>
        <div class="stat-value small">${fmtMoney(fuelCost)}</div>
        <div class="stat-sub">${fmtNum(totalLiters,0)} l ${cs?'celkem':'total'}</div>
      </div>
      <div class="stat-card" style="border-top:2px solid var(--accent)" title="${cs?'Průměrné náklady na palivo za kalendářní měsíc':'Average fuel costs per calendar month'}">
        <div class="stat-label">${cs?'Palivo / měsíc':'Fuel / month'}</div>
        <div class="stat-value small">${fmtMoney(avgFuelPerMonth)}</div>
        <div class="stat-sub">${cs?'Průměr za tankování':'Avg fuel spend'}</div>
      </div>
      <div class="stat-card" style="border-top:2px solid var(--green)" title="${cs?'Cena za km pouze z nákladů na palivo — palivo ÷ ujetých km':'Fuel-only cost per km — total fuel spend ÷ driven km'}">
        <div class="stat-label">${cs?'Cena za km (palivo)':'Fuel cost/km'}</div>
        <div class="stat-value small">${fmtMoney(kmDriven>0?fuelCost/kmDriven:0)}</div>
        <div class="stat-sub">${cs?'Pouze palivo':'Fuel only'}</div>
      </div>
      <div class="stat-card orange" title="${singleCarId?(cs?'Průměrná spotřeba vypočtená z plných natankování (metoda plné nádrže)':'Average consumption calculated from full fill-ups (full tank method)'):(cs?'Vážený průměr spotřeby: celkem litrů ÷ celkem km přes vybraná vozidla':'Weighted avg consumption: total litres ÷ total km across selected vehicles')}">
        <div class="stat-label">${t('avg_consumption')}</div>
        <div class="stat-value small">${avgC>0?fmtNum(avgC,1)+' l/100km':'—'}</div>
        <div class="stat-sub">${singleCarId?fuels.length+' '+(cs?'záznamů tankování':'fuel entries'):fmtNum(totalLiters,0)+' l / '+fmtNum(kmDriven)+' km'}</div>
      </div>
      ${avgPricePerLiter>0?`<div class="stat-card" style="border-top:2px solid var(--green)" title="${cs?'Průměrná cena za litr: celkové náklady na palivo ÷ celkový počet litrů':'Average price per litre: total fuel spend ÷ total litres'}">
        <div class="stat-label">${cs?'Cena za litr':'Price / litre'}</div>
        <div class="stat-value small">${fmtNum(avgPricePerLiter,2)} Kč/l</div>
        <div class="stat-sub">${fmtNum(totalLiters,0)} l ${cs?'celkem':'total'}</div>
      </div>`:''}
    </div>`;
  // Smart tooltip positioning — runs after DOM is painted
  requestAnimationFrame(positionChartTooltips);
}

// ─── ANALYTICS — VEHICLE COMPARISON ───────────────────────────
function renderAnalyticsCompareContent(el, tabBarHtml, cs){
  // Pick the cars to compare: respect the car switcher selection.
  // null = all active, '__all__' = all incl. inactive, carId = just that one (⇒ hint)
  const allActive=state.cars.filter(c=>!isCarArchived(c));
  const comparePool=state.analyticsCarId==='__all__'
    ?state.cars
    :state.analyticsCarId&&state.analyticsCarId!=='__all__'
      ?state.cars  // user picked a single car → still compare all (hint below)
      :allActive;

  if(comparePool.length<2){
    el.innerHTML=tabBarHtml+`<div class="empty"><div class="empty-icon">⇌</div><p>${cs?'Pro porovnání potřebujete alespoň 2 vozidla.':'Add at least 2 vehicles to use comparison.'}</p></div>`;
    return;
  }

  // If the user picked one specific car, show a hint
  const singleSelectedHint=(state.analyticsCarId&&state.analyticsCarId!=='__all__'&&state.analyticsCarId!==null)
    ?`<div style="font-size:.78rem;color:var(--text3);margin-bottom:16px;padding:10px 14px;background:var(--surface2);border-radius:var(--radius-sm);border:1px solid var(--border)">`
     +(cs?'Porovnání zobrazuje všechna vozidla. Pro výběr skupiny použijte přepínač vozidla výše.':'Comparison shows all vehicles. Use the vehicle switcher above to limit to active / all.')
     +`</div>`
    :'';

  // Compute metrics for each car — value null = data not available
  const carStats=comparePool.map(car=>{
    const km=getKmDriven(car.id);
    const svcCost=getServiceCost(car.id);
    const fuelCost=getTotalFuelCost(car.id);
    const totalCost=svcCost+fuelCost;
    const liters=getTotalLiters(car.id);
    const avgC=avgConsumptionVal(car.id);
    const fuels=getCarFuels(car.id);
    // Number of active months = unique YYYY-MM across all records and fuel entries
    const allDates=[...getCarRecords(car.id).map(r=>r.date),...fuels.map(f=>f.date)].filter(Boolean);
    const monthCount=new Set(allDates.map(d=>d.slice(0,7))).size||1;
    // Mileage over the last 12 months
    const _cutoff=new Date(); _cutoff.setFullYear(_cutoff.getFullYear()-1);
    const _cutoffStr=_cutoff.toISOString().slice(0,10);
    const _odoEntries=[
      ...getCarRecords(car.id).filter(r=>r.odo&&r.date).map(r=>({date:r.date,odo:+r.odo})),
      ...fuels.filter(f=>f.odo&&f.date).map(f=>({date:f.date,odo:+f.odo}))
    ].sort((a,b)=>a.date.localeCompare(b.date));
    const _maxOdoAll=_odoEntries.length?Math.max(..._odoEntries.map(e=>e.odo)):0;
    const _before=_odoEntries.filter(e=>e.date<_cutoffStr);
    const _odoAt12Start=_before.length?Math.max(..._before.map(e=>e.odo)):(getCar(car.id)?.startOdo||0);
    const km12m=(_maxOdoAll>0&&_maxOdoAll>_odoAt12Start)?_maxOdoAll-_odoAt12Start:null;
    return{
      car,
      km:                km>0?km:null,
      totalCost:         totalCost>0?totalCost:null,
      costPerKm:         km>0&&totalCost>0?totalCost/km:null,
      fuelCostPerKm:     km>0&&fuelCost>0?fuelCost/km:null,
      avgConsumption:    avgC>0?avgC:null,
      avgCostPerMonth:   totalCost>0?totalCost/monthCount:null,
      avgServicePerMonth: svcCost>0?svcCost/monthCount:null,
      avgPricePerLiter:  liters>0&&fuelCost>0?fuelCost/liters:null,
      km12m,
    };
  });

  // Helper: build a ranking card for a single metric.
  // lowerIsBetter=true → lowest value = green (best)
  // lowerIsBetter=false → neutral (informational), higher = warm colour
  function buildRankingCard(titleCs, titleEn, hintCs, hintEn, getValue, formatVal, lowerIsBetter){
    const title=cs?titleCs:titleEn;

    // Split into cars with data and without
    const withData=carStats.filter(s=>getValue(s)!=null).sort((a,b)=>{
      const va=getValue(a), vb=getValue(b);
      return lowerIsBetter?(va-vb):(vb-va); // best first
    });
    const noData=carStats.filter(s=>getValue(s)==null);

    if(!withData.length) return ''; // metric has no data at all → hide the card

    const maxVal=Math.max(...withData.map(s=>getValue(s)));

    const rowsHtml=withData.map((s,i)=>{
      const val=getValue(s);
      const barPct=maxVal>0?(val/maxVal*100).toFixed(1):0;
      // Colour class: best = first, worst = last (only when ≥2 cars with data)
      let cls='cmp-mid';
      if(withData.length>=2){
        if(i===0) cls='cmp-best';
        else if(i===withData.length-1) cls='cmp-worst';
      } else {
        cls='cmp-best';
      }
      const rankLabel=i===0?'#1':`#${i+1}`;
      const plate=s.car.plate?`<span class="cmp-row-plate">${esc(s.car.plate)}</span>`:'';
      const carName=esc(`${s.car.make||''} ${s.car.model||''}`.trim()||s.car.id);
      return `<div class="cmp-row ${cls}">
        <span class="cmp-rank">${rankLabel}</span>
        ${carDotHtml(s.car.color||null,'cmp-dot')}
        <span class="cmp-row-name" title="${carName}${s.car.plate?' · '+esc(s.car.plate):''}">${carName}${plate}</span>
        <div class="cmp-bar-wrap"><div class="cmp-bar-fill" style="width:${barPct}%"></div></div>
        <span class="cmp-row-val">${formatVal(val)}</span>
      </div>`;
    }).join('');

    // Cars without data at the end, greyed out
    const naRowsHtml=noData.map(s=>{
      const carName=esc(`${s.car.make||''} ${s.car.model||''}`.trim()||s.car.id);
      const plate=s.car.plate?`<span class="cmp-row-plate">${esc(s.car.plate)}</span>`:'';
      return `<div class="cmp-row cmp-na">
        <span class="cmp-rank">—</span>
        ${carDotHtml(s.car.color||null,'cmp-dot')}
        <span class="cmp-row-name">${carName}${plate}</span>
        <span class="cmp-row-val">—</span>
      </div>`;
    }).join('');

    return `<div class="cmp-card">
      <div class="cmp-card-title">${esc(title)}</div>
      ${rowsHtml}${naRowsHtml}
    </div>`;
  }

  // Metric definitions — order = visual card order
  const fmtKm=v=>`${fmtNum(v)} km`;
  const fmtCzkKm=v=>`${fmtNum(v,2)} Kč/km`;
  const fmtConsumption=v=>`${fmtNum(v,1)} l/100km`;
  const fmtCzk=v=>fmtMoney(v);
  const fmtLiter=v=>`${fmtNum(v,2)} Kč/l`;

  const rankingCardsHtml=[
    buildRankingCard('Průměrná spotřeba','Avg. consumption',
      'nižší = lepší','lower = better',
      s=>s.avgConsumption, fmtConsumption, true),
    buildRankingCard('Cena za km (vše)','Cost per km (total)',
      'nižší = lepší · servis + palivo','lower = better · service + fuel',
      s=>s.costPerKm, fmtCzkKm, true),
    buildRankingCard('Cena za km (palivo)','Fuel cost per km',
      'nižší = lepší','lower = better',
      s=>s.fuelCostPerKm, fmtCzkKm, true),
    buildRankingCard('Průměrná cena za litr','Avg. price per litre',
      'nižší = lepší','lower = better',
      s=>s.avgPricePerLiter, fmtLiter, true),
    buildRankingCard('Celkové průměrné náklady / měsíc','Total avg. cost / month',
      '','',
      s=>s.avgCostPerMonth, fmtCzk, true),
    buildRankingCard('Průměrné náklady za servis','Avg. service cost / month',
      '','',
      s=>s.avgServicePerMonth, fmtCzk, true),
    buildRankingCard('Celkové náklady','Total costs',
      'servis + palivo · bez nákupu','service + fuel · excl. purchase',
      s=>s.totalCost, fmtCzk, true),
    buildRankingCard('Celkový nájezd','Total mileage',
      'informativní','informational',
      s=>s.km, fmtKm, false),
    buildRankingCard('Nájezd za posledních 12 měsíců','Mileage (last 12 months)',
      'informativní','informational',
      s=>s.km12m, fmtKm, false),
  ].filter(Boolean).join('');

  // ── Comparison table (detail) ────────────────────────────
  // Columns = metrics, rows = cars
  const tableCols=[
    {key:'km',         labelCs:'Nájezd',          labelEn:'Mileage',        fmt:fmtKm,          lower:false},
    {key:'totalCost',  labelCs:'Náklady celkem',   labelEn:'Total costs',    fmt:fmtCzk,         lower:true},
    {key:'costPerKm',  labelCs:'Kč/km (vše)',      labelEn:'Cost/km (all)',  fmt:fmtCzkKm,       lower:true},
    {key:'fuelCostPerKm',labelCs:'Kč/km (palivo)', labelEn:'Fuel cost/km',  fmt:fmtCzkKm,       lower:true},
    {key:'avgConsumption',labelCs:'l/100km',        labelEn:'l/100km',       fmt:fmtConsumption, lower:true},
    {key:'avgCostPerMonth',labelCs:'Kč/měsíc',     labelEn:'Cost/month',    fmt:fmtCzk,         lower:true},
    {key:'avgServicePerMonth',labelCs:'Servis/měsíc', labelEn:'Service/month', fmt:fmtCzk,       lower:true},
  ];

  // For each column find min/max (only from cars that have data)
  const colMinMax=tableCols.map(col=>{
    const vals=carStats.map(s=>s[col.key]).filter(v=>v!=null);
    return{min:vals.length?Math.min(...vals):null, max:vals.length?Math.max(...vals):null};
  });

  const _sk=_cmpTableSort.key, _sd=_cmpTableSort.dir;
  const _arrow=k=>_sk===k?(_sd===1?' ▲':' ▼'):'';
  const theadHtml='<tr>'
    +`<th data-action="cmpTableSort" data-key="_name">${cs?'Vozidlo':'Vehicle'}${_arrow('_name')}</th>`
    +tableCols.map(col=>`<th data-action="cmpTableSort" data-key="${col.key}">${cs?col.labelCs:col.labelEn}${_arrow(col.key)}</th>`).join('')
    +'</tr>';

  // Sort rows by the active column
  const sortedPool=_sk==null?[...comparePool]:[...comparePool].sort((a,b)=>{
    if(_sk==='_name'){
      const na=`${a.make||''} ${a.model||''}`.trim().toLowerCase();
      const nb=`${b.make||''} ${b.model||''}`.trim().toLowerCase();
      return _sd*(na<nb?-1:na>nb?1:0);
    }
    const sa=carStats.find(x=>x.car.id===a.id);
    const sb=carStats.find(x=>x.car.id===b.id);
    const va=sa?sa[_sk]:null, vb=sb?sb[_sk]:null;
    if(va==null&&vb==null) return 0;
    if(va==null) return 1;
    if(vb==null) return -1;
    return _sd*(va-vb);
  });

  const tbodyHtml=sortedPool.map(car=>{
    const s=carStats.find(x=>x.car.id===car.id);
    const carName=`${car.make||''} ${car.model||''}`.trim()||car.id;
    const cellsHtml=tableCols.map((col,ci)=>{
      const val=s?s[col.key]:null;
      if(val==null) return `<td class="cell-na">—</td>`;
      const mm=colMinMax[ci];
      let cls='';
      if(mm.min!=null&&mm.max!=null&&mm.min!==mm.max){
        const isBest=col.lower?(val===mm.min):(val===mm.max);
        const isWorst=col.lower?(val===mm.max):(val===mm.min);
        if(isBest) cls='cell-best';
        else if(isWorst) cls='cell-worst';
      }
      return `<td class="${cls}">${col.fmt(val)}</td>`;
    }).join('');
    return `<tr><td>${carDotHtml(car.color||null,'cmp-dot')}${esc(carName)}${car.plate?` <span style="font-size:.7rem;color:var(--text3);font-family:var(--font-mono)">${esc(car.plate)}</span>`:''}</td>${cellsHtml}</tr>`;
  }).join('');

  const tableHtml=`<div class="cmp-table-section">
    <div class="section-title">${cs?'Tabulka porovnání':'Comparison table'}</div>
    <div class="cmp-table-wrap">
      <table class="cmp-table">
        <thead>${theadHtml}</thead>
        <tbody>${tbodyHtml}</tbody>
      </table>
    </div>
  </div>`;

  el.innerHTML=tabBarHtml
    +singleSelectedHint
    +`<div class="section-title" style="margin-bottom:16px">${cs?'Pořadí podle metriky':'Ranking by metric'}</div>`
    +`<div class="cmp-grid">${rankingCardsHtml}</div>`
    +tableHtml;
}

// Position bar tooltips so they never overflow the chart container
function toggleChartTooltip(col){
  const allCols=document.querySelectorAll('.bar-col');
  const wasOpen=col.classList.contains('pinned');
  // Close all
  allCols.forEach(c=>c.classList.remove('pinned'));
  // If it wasn't open, open just this one
  if(!wasOpen) col.classList.add('pinned');
}

function positionChartTooltips(){
  const chartInner=document.querySelector('.bar-chart-inner');
  if(!chartInner) return;
  const cols=chartInner.querySelectorAll('.bar-col');
  const viewportW=window.innerWidth;
  cols.forEach(col=>{
    const tip=col.querySelector('.bar-tooltip');
    if(!tip) return;
    tip.style.visibility='hidden';
    tip.style.display='block';
    const tipW=tip.offsetWidth;
    tip.style.display='';
    tip.style.visibility='';
    const cr=col.getBoundingClientRect();
    const centerX=cr.left+cr.width/2;
    tip.classList.remove('tip-left','tip-center','tip-right');
    if(centerX-tipW/2 < 8) tip.classList.add('tip-left');
    else if(centerX+tipW/2 > viewportW-8) tip.classList.add('tip-right');
    else tip.classList.add('tip-center');
  });
}

// ─── REMINDERS PAGE ──────────────────────────────────────────
// ─── AUTO-GENERATED REMINDERS ────────────────────────────────
// Dynamically generated reminders — do not require persistence in state
function getAutoReminders(car){
  const cs=state.lang==='cs';
  const today=new Date();today.setHours(0,0,0,0);
  const reminders=[];

  function dateRem(name,isoDate,warnDays=30){
    if(!isoDate) return;
    const d=new Date(isoDate+'T12:00:00');
    const diff=Math.round((d-today)/86400000);
    const sc=diff<0?'due':diff<warnDays?'warn':'ok';
    const detail=diff<0
      ?`${Math.abs(diff)} ${t('days')} ${cs?'prošlé':'overdue'}`
      :`${diff} ${t('days')}`;
    reminders.push({id:'auto_'+name+'_'+car.id, carId:car.id, name,
      sc, st:diff<0?t('overdue'):diff<warnDays?t('due_soon'):t('ok'),
      detail, meta:fmtDate(isoDate), auto:true});
  }

  dateRem(cs?'STK':'MOT', car.stk, car.stkWarn||30);
  dateRem(cs?'Emise':'Emissions', car.emission, car.emissionWarn||30);
  dateRem(cs?'Pojištění POV':'Liability ins.', car.pov, car.povWarn||30);
  dateRem(cs?'Havarijní pojištění':'Comprehensive ins.', car.insurance, car.insuranceWarn||30);
  dateRem(cs?'Asistenční služby':'Roadside assistance', car.assist, car.assistWarn||30);
  dateRem(cs?'Dálniční známka':'Motorway vignette', car.vignette, car.vignetteWarn||30);

  // Tyre swap — only if enabled in settings, car is drivable and not historic
  if(state.settings.tireReminders && isCarDriving(car) && car.classification!=='historic'){
    const year=today.getFullYear();
    // Summer swap: alert 30 days before 31 March
    const summerDeadline=new Date(year, 2, 31); // 31 Mar
    const winterDeadline=new Date(year, 10, 1); // 1 Nov
    // If we are in the winter period (1 Nov – 31 Mar), alert about the summer swap
    const inWinter=today.getMonth()>=10||today.getMonth()<=2; // Nov–Mar
    // Next summer swap
    let nextSummer=new Date(year, 2, 31);
    if(today>nextSummer) nextSummer=new Date(year+1, 2, 31);
    const diffSummer=Math.round((nextSummer-today)/86400000);
    if(diffSummer<=30){
      const sc=diffSummer<0?'due':diffSummer<7?'warn':'warn';
      const summerRaw=car.tyres?.summer?tyreSummary(car.tyres.summer):'';
      const summerSize=typeof summerRaw==='object'?summerRaw.front:summerRaw;
      const summerName=(cs?'Přezutí na letní':'Switch to summer')+(summerSize?` — ${summerSize}`:'');
      reminders.push({id:'auto_tire_summer_'+car.id, carId:car.id,
        name:summerName,
        sc, st:diffSummer<0?t('overdue'):t('due_soon'),
        detail:diffSummer<0?`${Math.abs(diffSummer)} ${t('days')} ${cs?'prošlé':'overdue'}`:`${diffSummer} ${t('days')}`,
        meta:cs?'Termín: 31. 3.':'Deadline: 31 Mar', auto:true});
    }
    // Next winter swap
    let nextWinter=new Date(year, 10, 1);
    if(today>nextWinter) nextWinter=new Date(year+1, 10, 1);
    const diffWinter=Math.round((nextWinter-today)/86400000);
    if(diffWinter<=30){
      const sc=diffWinter<0?'due':'warn';
      const winterRaw=car.tyres?.winter?tyreSummary(car.tyres.winter):'';
      const winterSize=typeof winterRaw==='object'?winterRaw.front:winterRaw;
      const winterName=(cs?'Přezutí na zimní':'Switch to winter')+(winterSize?` — ${winterSize}`:'');
      reminders.push({id:'auto_tire_winter_'+car.id, carId:car.id,
        name:winterName,
        sc, st:diffWinter<0?t('overdue'):t('due_soon'),
        detail:diffWinter<0?`${Math.abs(diffWinter)} ${t('days')} ${cs?'prošlé':'overdue'}`:`${diffWinter} ${t('days')}`,
        meta:cs?'Termín: 1. 11.':'Deadline: 1 Nov', auto:true});
    }
  }

  // Gearbox oil change (automatic transmission)
  if(car.hasAutomatic&&car.gearboxOilInterval&&car.gearboxOilLastKm){
    const maxOdo=getMaxOdo(car.id);
    const left=(car.gearboxOilLastKm+car.gearboxOilInterval)-maxOdo;
    const warnKm=car.gearboxOilWarn||1000;
    if(left<=0||left<=warnKm){
      const sc=left<=0?'due':'warn';
      reminders.push({id:'auto_gearbox_oil_'+car.id, carId:car.id,
        name:cs?'Výměna oleje v převodovce':'Gearbox oil change',
        sc, st:left<=0?t('overdue'):t('due_soon'),
        detail:left<=0?`${fmtNum(Math.abs(left))} km ${cs?'prošlé':'overdue'}`:`${fmtNum(left)} km ${t('km_left')}`,
        meta:`${fmtNum(car.gearboxOilLastKm)} + ${fmtNum(car.gearboxOilInterval)} km`, auto:true});
    }
  }
  // 4x4 transfer-case oil change (4x4 drive)
  if(car.has4x4&&car.xferOilInterval&&car.xferOilLastKm){
    const maxOdo=getMaxOdo(car.id);
    const left=(car.xferOilLastKm+car.xferOilInterval)-maxOdo;
    const warnKm=car.xferOilWarn||1000;
    if(left<=0||left<=warnKm){
      const sc=left<=0?'due':'warn';
      reminders.push({id:'auto_4x4_oil_'+car.id, carId:car.id,
        name:cs?'Výměna oleje ve čtyřkolce':'4×4 oil change',
        sc, st:left<=0?t('overdue'):t('due_soon'),
        detail:left<=0?`${fmtNum(Math.abs(left))} km ${cs?'prošlé':'overdue'}`:`${fmtNum(left)} km ${t('km_left')}`,
        meta:`${fmtNum(car.xferOilLastKm)} + ${fmtNum(car.xferOilInterval)} km`, auto:true});
    }
  }

  return reminders.filter(r=>r.sc!=='ok'); // Zobrazit pouze warn a due
}

function renderRemindersPage(){
  const el=document.getElementById('content');
  const cs=state.lang==='cs';

  // No inline picker — uses title-bar picker injected by renderPage()
  const pickedCar=state.remindersCarId?getCar(state.remindersCarId):null;
  const allActiveCarsRem=state.cars.filter(c=>!isCarArchived(c)); // excluding decommissioned
  const reminderCars=pickedCar?[pickedCar]:allActiveCarsRem;

  // Split into drivable (Operational / For sale) and suspended (Storage / In restoration)
  const activeRC = reminderCars.filter(c => !isCarSuspended(c));
  const suspendedRC = reminderCars.filter(c => isCarSuspended(c));
  const hasHistoric = activeRC.some(c => c.classification==='historic');

  const maxOdo=pickedCar?getMaxOdo(pickedCar.id):0;
  const today=new Date();today.setHours(0,0,0,0);

  function renderReminderCard(rem, isAuto=false){
    let sc=rem.sc||'ok', st=rem.st||t('ok'), detail=rem.detail||'';
    if(!isAuto){
      const remCarOdo=rem.carId?getMaxOdo(rem.carId):maxOdo;
      if(rem.type==='km'){
        const left=(rem.lastDone||0)+(rem.interval||0)-remCarOdo;
        if(left<=0){sc='due';st=t('overdue');}else if(left<=(rem.warnAt||1000)){sc='warn';st=t('due_soon');}else{sc='ok';st=t('ok');}
        detail=left<=0?`${fmtNum(Math.abs(left))} km ${cs?'prošlé':'overdue'}`:
               `${fmtNum(left)} km ${t('km_left')}`;
      }else if(rem.type==='date'&&rem.date){
        // With an explicit time, compare down to the minute; without it compare
        // against noon of the day (existing behaviour). Preserves the > / < 0 semantics.
        const nowD=new Date();
        const iso=rem.time?`${rem.date}T${rem.time}:00`:`${rem.date}T12:00:00`;
        const d=new Date(iso);
        if(rem.time){
          const diffMs=d-nowD;
          const diffDays=Math.round(diffMs/86400000);
          if(diffMs<0){sc='due';st=t('overdue');}
          else if(diffDays<30){sc='warn';st=t('due_soon');}
          else{sc='ok';st=t('ok');}
          if(diffMs<0){
            const absH=Math.round(Math.abs(diffMs)/3600000);
            detail=absH<48?`${absH} h ${cs?'prošlé':'overdue'}`:`${Math.round(absH/24)} ${t('days')} ${cs?'prošlé':'overdue'}`;
          } else {
            const totH=Math.round(diffMs/3600000);
            detail=totH<48?`${totH} h`:`${Math.round(totH/24)} ${t('days')}`;
          }
        } else {
          const diff=Math.round((d-today)/86400000);
          if(diff<0){sc='due';st=t('overdue');}else if(diff<30){sc='warn';st=t('due_soon');}else{sc='ok';st=t('ok');}
          detail=diff<0?`${Math.abs(diff)} ${t('days')} ${cs?'prošlé':'overdue'}`:`${diff} ${t('days')}`;
        }
      }
    }
    const carName=getCar(rem.carId);
    const carLabel=carName?`${carName.make||''} ${carName.model||''}`.trim():'';
    return`<div class="reminder-card ${sc}">
      ${isAuto?`<div class="reminder-name">${esc(carLabel)}</div>`
              :`<div class="reminder-name">${esc(carLabel)}</div>`}
      <div class="reminder-val">${esc(rem.name)}</div>
      <div class="reminder-meta">${isAuto?esc(rem.meta):(rem.type==='km'?`${fmtNum(rem.lastDone||0)} + ${fmtNum(rem.interval||0)} km`:fmtDate(rem.date)+(rem.time?` ${esc(rem.time)}`:''))}</div>
      <div class="reminder-meta">${esc(detail)}</div>
      <div class="reminder-status ${sc}">${esc(st)}</div>
      ${!isAuto?`<div style="display:flex;justify-content:flex-end;align-items:center;gap:8px;margin-top:8px;">${(rem.notify!==false)?`<span class="rem-bell" title="${esc(t('notify_indicator_title'))}" style="font-size:1rem;line-height:1;opacity:${state.settings.notificationsEnabled?'1':'.35'};color:${state.settings.notificationsEnabled?'var(--accent)':'var(--text3)'};">🔔</span>`:''}<button class="row-btn del" data-action="deleteReminder" data-id="${safeId(rem.id)}" style="opacity:1;" title="${cs?'Smazat připomínku':'Delete reminder'}">✕</button></div>`:''}      
    </div>`;
  }

  // Helper — renders the auto + manual block for a given list of cars
  function renderRemindersFor(cars){
    const autoRem  = cars.flatMap(c=>getAutoReminders(c));
    const manualR  = cars.flatMap(c=>state.reminders.filter(r=>r.carId===c.id));
    return `
      ${autoRem.length?`
        <div class="section-subtitle" style="margin-top:8px;color:var(--text3);font-size:.85rem;">${cs?'Automatické připomínky':'Automatic reminders'}</div>
        <div class="reminders-grid" style="margin-bottom:18px;">
          ${autoRem.map(r=>renderReminderCard(r,true)).join('')}
        </div>`:''}
      <div class="section-subtitle" style="color:var(--text3);font-size:.85rem;">${cs?'Vlastní připomínky':'Custom reminders'}</div>
      ${!manualR.length
        ?`<div class="empty" style="padding:18px 14px;"><p style="margin:0;color:var(--text3)">${t('no_reminders')}</p></div>`
        :`<div class="reminders-grid">${manualR.map(r=>renderReminderCard(r,false)).join('')}</div>`}
    `;
  }

  const suspendedCollapsed = state.remindersSuspendedCollapsed!==false; // default sbaleno

  el.innerHTML=`
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;">
      <span class="section-title" style="margin:0;flex:1;min-width:160px;">${t('reminders_title')}</span>
      <button class="btn btn-primary" data-action="openReminderModal">${t('add_reminder')}</button>
    </div>

    ${hasHistoric?`
      <div class="info-card" style="background:rgba(108,143,255,.08);border:1px solid rgba(108,143,255,.25);border-radius:10px;padding:10px 14px;margin-bottom:16px;color:var(--text2);font-size:.88rem;">
        <strong style="color:var(--accent)">${cs?'Historické vozidlo':'Historic vehicle'}:</strong> ${t('historic_hint')}
      </div>`:''}

    ${activeRC.length
      ? renderRemindersFor(activeRC)
      : `<div class="empty" style="padding:28px 20px;"><div class="empty-icon">— —</div><p>${cs?'Žádná vozidla v provozu':'No vehicles in service'}</p></div>`}

    ${suspendedRC.length?`
      <div class="section-title section-collapse ${suspendedCollapsed?'collapsed':''}" data-action="toggleRemindersSuspended" style="cursor:pointer;margin-top:24px;display:flex;align-items:center;gap:8px;min-width:0;">
        <span class="chevron" style="display:inline-block;transition:transform .2s;flex-shrink:0;${suspendedCollapsed?'':'transform:rotate(90deg)'}">▶</span>
        <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${t('reminders_suspended_section')} (${suspendedRC.length})</span>
      </div>
      <div id="reminders-suspended-grid" style="${suspendedCollapsed?'display:none':''};opacity:.75">
        ${renderRemindersFor(suspendedRC)}
      </div>`:''}
  `;
}

// ─── SERVICE / JOBS ──────────────────────────────────────────
// Planned service (work orders) — the car has a scheduled shop visit
// with specific tasks, a status (planned/in_progress/done/cancelled)
// and an estimated price. When finished it can be converted to a record in one click.

// State machine: planned ↔ in_progress → done   (from any state → cancelled)

// Find the active (in_progress) job for a vehicle — used by the Fleet badge.
function getActiveJobForCar(carId){
  return state.jobs.find(j=>j.carId===carId && j.status==='in_progress');
}
// Find the nearest planned job for a vehicle (status planned, lowest startDate).
function getNextPlannedJobForCar(carId){
  return state.jobs
    .filter(j=>j.carId===carId && j.status==='planned')
    .sort((a,b)=>(a.startDate||'').localeCompare(b.startDate||''))[0];
}
// Set of unique shops from history (datalist autocomplete in the modal).
function getKnownShops(){
  const set=new Set();
  state.jobs.forEach(j=>{ if(j.shop) set.add(j.shop); });
  return [...set].sort();
}

function renderServicePage(){
  const el=document.getElementById('content');
  const cs=state.lang==='cs';

  const inProgress = state.jobs.filter(j=>j.status==='in_progress');
  const planned    = state.jobs.filter(j=>j.status==='planned')
    .sort((a,b)=>(a.startDate||'').localeCompare(b.startDate||''));
  const done       = state.jobs.filter(j=>j.status==='done')
    .sort((a,b)=>(b.endDate||b.startDate||'').localeCompare(a.endDate||a.startDate||''));
  const cancelled  = state.jobs.filter(j=>j.status==='cancelled');

  function jobCard(j){
    const car=getCar(j.carId);
    const carLabel=car?`${car.make||''} ${car.model||''}`.trim()+(car.plate?` (${car.plate})`:''):'—';
    const carArchived = car && isCarArchived(car);
    const tasksDone=j.tasks?j.tasks.filter(tk=>tk.done).length:0;
    const tasksTotal=j.tasks?j.tasks.length:0;
    const tasksList=j.tasks&&j.tasks.length
      ? `<ul class="job-tasks">${j.tasks.map((tk,i)=>`
          <li class="${tk.done?'done':''}">
            <input type="checkbox" ${tk.done?'checked':''} data-action="toggleJobTask" data-id="${safeId(j.id)}" data-idx="${i}" data-stop-propagation="1">
            <span>${esc(tk.text)}</span>
          </li>`).join('')}</ul>`
      : '';
    const dateRange = j.endDate && j.endDate!==j.startDate
      ? `${fmtDate(j.startDate)} → ${fmtDate(j.endDate)}`
      : fmtDate(j.startDate);

    // State-specific actions in the footer
    let actions = '';
    if(j.status==='planned'){
      actions = `
        <button class="btn btn-primary" data-action="setJobStatus" data-id="${safeId(j.id)}" data-status="in_progress">▶ ${t('mark_in_progress')}</button>
        <button class="btn btn-ghost" data-action="openJobModal" data-id="${safeId(j.id)}">${cs?'Upravit':'Edit'}</button>
        <button class="btn btn-ghost" data-action="deleteJob" data-id="${safeId(j.id)}">${cs?'Smazat':'Delete'}</button>`;
    } else if(j.status==='in_progress'){
      actions = `
        <button class="btn btn-primary" data-action="convertJobToRecord" data-id="${safeId(j.id)}">✓ ${t('mark_done')}</button>
        <button class="btn btn-ghost" data-action="openJobModal" data-id="${safeId(j.id)}">${cs?'Upravit':'Edit'}</button>
        <button class="btn btn-ghost" data-action="setJobStatus" data-id="${safeId(j.id)}" data-status="cancelled">${cs?'Zrušit':'Cancel'}</button>`;
    } else if(j.status==='done' || j.status==='cancelled'){
      actions = `
        <button class="btn btn-ghost" data-action="openJobModal" data-id="${safeId(j.id)}">${cs?'Upravit':'Edit'}</button>
        <button class="btn btn-ghost" data-action="deleteJob" data-id="${safeId(j.id)}">${cs?'Smazat':'Delete'}</button>`;
    }

    return `<div class="job-card ${j.status}${carArchived?' archived':''}">
      <div class="job-card-head">
        <div class="job-card-title">
          <div class="job-car">${esc(carLabel)}${carArchived?` <span class="status-badge st-decommissioned" style="margin-left:6px;font-size:.68rem;vertical-align:middle">${esc(t('car_status_decommissioned'))}</span>`:''}</div>
          ${j.shop?`<div class="job-shop">${esc(j.shop)}</div>`:''}
        </div>
        <span class="job-status-pill ${j.status}">${esc(t('job_status_'+j.status))}</span>
      </div>
      <div class="job-dates">${dateRange||''}</div>
      ${tasksList}
      ${tasksTotal>0?`<div class="job-cost">${tasksDone}/${tasksTotal} ${cs?'úkonů hotovo':'tasks done'}</div>`:''}
      ${j.estimatedCost?`<div class="job-cost">${cs?'Odhad':'Estimate'}: <strong>${fmtMoney(j.estimatedCost)}</strong></div>`:''}
      ${j.finalCost?`<div class="job-cost">${cs?'Konečná cena':'Final cost'}: <strong>${fmtMoney(j.finalCost)}</strong></div>`:''}
      ${j.notes?`<div class="job-cost" style="white-space:pre-wrap">${esc(j.notes)}</div>`:''}
      <div class="job-actions">${actions}</div>
    </div>`;
  }

  function section(title, items, collapsed){
    if(!items.length) return '';
    const id = 'job-sect-'+title.replace(/\s/g,'-');
    return `<div class="section-title job-section-collapse ${collapsed?'collapsed':''}"
              data-action="toggleJobSection" data-id="${id}">
              <span class="chev">▼</span> ${esc(title)} <span style="color:var(--text3);font-weight:400">(${items.length})</span>
            </div>
            <div class="jobs-grid" id="${id}" ${collapsed?'style="display:none"':''}>
              ${items.map(jobCard).join('')}
            </div>`;
  }

  const noCars = state.cars.length===0;
  const noServiceableCars = state.cars.filter(c=>!isCarArchived(c)).length===0;
  const noJobs = state.jobs.length===0;

  el.innerHTML = `
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;">
      <span class="section-title" style="margin:0;flex:1;">${t('service_title')}</span>
      <button class="btn btn-primary" data-action="openJobModal" ${noServiceableCars?'disabled':''} ${noServiceableCars?'title="'+esc(cs?'Žádné servisovatelné auto (všechna vyřazená)':'No serviceable vehicles (all decommissioned)')+'"':''}>+ ${t('new_job')}</button>
    </div>

    ${noCars
      ? `<div class="empty"><div class="empty-icon">— —</div><p>${cs?'Nejdřív přidejte vozidlo':'Add a vehicle first'}</p></div>`
      : noJobs
        ? `<div class="empty"><div class="empty-icon">—</div><p>${t('no_jobs')}</p>
             ${noServiceableCars?'':`<button class="btn btn-primary" data-action="openJobModal" style="margin-top:16px;">+ ${t('new_job')}</button>`}</div>`
        : `${section(t('job_section_current'), inProgress, false)}
           ${section(t('job_section_planned'), planned, false)}
           ${section(t('job_section_done'), done, true)}
           ${section(t('job_section_cancelled'), cancelled, true)}`}
  `;
}

function toggleJobSection(id){
  const head = document.querySelector(`.job-section-collapse[data-id="${id}"]`);
  const body = document.getElementById(id);
  if(!head||!body) return;
  const isCollapsed = head.classList.toggle('collapsed');
  body.style.display = isCollapsed ? 'none' : '';
}

// Toggle the Archive section on the Fleet page (collapsible, default expanded).
function toggleArchiveSection(){
  state.archiveCollapsed = !(state.archiveCollapsed===true);
  const grid = document.getElementById('fleet-archive-grid');
  const head = document.querySelector('[data-action="toggleArchiveSection"]');
  if(grid) grid.style.display = state.archiveCollapsed ? 'none' : '';
  if(head) head.classList.toggle('collapsed', state.archiveCollapsed);
}

// Toggle the Suspended vehicles section in Reminders (default collapsed).
function toggleRemindersSuspended(){
  state.remindersSuspendedCollapsed = !(state.remindersSuspendedCollapsed===false);
  const grid = document.getElementById('reminders-suspended-grid');
  const head = document.querySelector('[data-action="toggleRemindersSuspended"]');
  if(grid) grid.style.display = state.remindersSuspendedCollapsed ? 'none' : '';
  if(head){
    head.classList.toggle('collapsed', state.remindersSuspendedCollapsed);
    const chev = head.querySelector('.chevron');
    if(chev) chev.style.transform = state.remindersSuspendedCollapsed ? '' : 'rotate(90deg)';
  }
}

// ─── JOB MODAL ───────────────────────────────────────────────
// Render the task-row list — each row is editable + removable
function renderJobTasksList(tasks){
  const cs = state.lang==='cs';
  const list = document.getElementById('j-tasks-list');
  if(!list) return;
  if(!tasks.length){
    list.innerHTML = `<div style="color:var(--text3);font-size:.8rem;font-style:italic;">${cs?'Žádné úkony — přidejte tlačítkem níže':'No tasks — add with the button below'}</div>`;
    return;
  }
  list.innerHTML = tasks.map((tk,i)=>`
    <div class="job-task-row">
      <input type="checkbox" data-onchange="toggleJobModalTask" data-idx="${i}" ${tk.done?'checked':''} title="${cs?'Hotovo':'Done'}">
      <input type="text" class="form-input" data-oninput="updateJobModalTask" data-idx="${i}"
             maxlength="200" value="${esc(tk.text)}" placeholder="${cs?'Např. Výměna oleje':'e.g. Oil change'}">
      <button type="button" class="row-btn del" data-action="removeJobModalTask" data-idx="${i}" title="${cs?'Odebrat':'Remove'}">✕</button>
    </div>`).join('');
}

// State scoped to the open modal (holds in-progress tasks)
let _jobModalTasks = [];

function openJobModal(jobId){
  const cs = state.lang==='cs';
  state.editingJobId = jobId || null;
  const job = jobId ? state.jobs.find(j=>j.id===jobId) : null;
  document.getElementById('job-modal-title').textContent = job ? t('edit_job') : t('new_job');

  // Vehicle — decommissioned cars are not offered for service.
  // If we are editing an existing job on an already-decommissioned car, keep
  // it in the list (otherwise its value would disappear).
  const carSel = document.getElementById('j-car');
  const eligibleCars = state.cars.filter(c => !isCarArchived(c) || (job && job.carId===c.id));
  carSel.innerHTML = eligibleCars.map(c=>{
    const sel = (job?job.carId:state.currentCarId)===c.id ? 'selected':'';
    const archMark = isCarArchived(c) ? ' · '+t('car_status_decommissioned') : '';
    return `<option value="${esc(c.id)}" ${sel}>${esc(c.make||'')} ${esc(c.model||c.name||'')} ${c.plate?'('+esc(c.plate)+')':''}${archMark}</option>`;
  }).join('');

  // Stav
  document.getElementById('j-status').value = job?.status || 'planned';

  // Shop + datalist
  document.getElementById('j-shop').value = job?.shop || '';
  const dl = document.getElementById('j-shop-list');
  dl.innerHTML = getKnownShops().map(s=>`<option value="${esc(s)}">`).join('');

  // Datumy
  const today = new Date().toISOString().slice(0,10);
  setDateTriple('j-start', job?.startDate || today);
  setDateTriple('j-end',   job?.endDate   || '');

  // Price and note
  document.getElementById('j-cost').value = job?.estimatedCost ?? '';
  document.getElementById('j-final-cost').value = job?.finalCost ?? '';
  document.getElementById('j-note').value = job?.notes || '';

  // Tasks (cloned, edited on the copy — applied only on save)
  _jobModalTasks = job?.tasks ? job.tasks.map(tk=>({text:tk.text,done:!!tk.done})) : [];
  renderJobTasksList(_jobModalTasks);

  document.getElementById('job-errors').innerHTML = '';
  openModal('job-modal');
}

function addJobTask(){
  _jobModalTasks.push({text:'',done:false});
  renderJobTasksList(_jobModalTasks);
  // Focus the last input for smooth entry
  const inputs = document.querySelectorAll('#j-tasks-list input[type="text"]');
  inputs[inputs.length-1]?.focus();
}
function removeJobModalTask(idx){
  _jobModalTasks.splice(idx,1);
  renderJobTasksList(_jobModalTasks);
}
function toggleJobModalTask(idx, checked){
  if(_jobModalTasks[idx]) _jobModalTasks[idx].done = checked;
}
function updateJobModalTask(idx, text){
  if(_jobModalTasks[idx]) _jobModalTasks[idx].text = text;
}

function saveJob(){
  const cs = state.lang==='cs';
  const errors = [];
  const carId = document.getElementById('j-car').value;
  const status = document.getElementById('j-status').value;
  const shop = document.getElementById('j-shop').value.trim();
  const startDate = getDateTriple('j-start');
  const endDate = getDateTriple('j-end');
  const estimatedCost = parseFloat(document.getElementById('j-cost').value) || 0;
  const finalCost = parseFloat(document.getElementById('j-final-cost').value) || 0;
  const notes = document.getElementById('j-note').value.trim();

  if(!carId) errors.push(cs?'Vyberte vozidlo':'Select a vehicle');
  if(!startDate) errors.push(cs?'Neplatné nebo neúplné datum začátku':'Invalid or incomplete start date');
  if(endDate===null) errors.push(cs?'Neplatné datum konce':'Invalid end date');
  if(startDate && endDate && endDate<startDate) errors.push(cs?'Konec musí být po začátku':'End date must be after start');

  // Drop empty tasks (user may leave a row blank)
  const tasks = _jobModalTasks.map(tk=>({text:(tk.text||'').trim(),done:!!tk.done})).filter(tk=>tk.text);

  if(errors.length){
    document.getElementById('job-errors').innerHTML = errors.map(e=>`<div class="form-error">${esc(e)}</div>`).join('');
    return;
  }

  if(state.editingJobId){
    const idx = state.jobs.findIndex(j=>j.id===state.editingJobId);
    if(idx>=0){
      state.jobs[idx] = {...state.jobs[idx], carId, status, shop, startDate, endDate:endDate||'', estimatedCost, finalCost, notes, tasks, updatedAt:new Date().toISOString()};
    }
  } else {
    state.jobs.push({id:uid(),carId,status,shop,startDate,endDate:endDate||'',estimatedCost,finalCost,notes,tasks,createdAt:new Date().toISOString()});
  }
  saveData();
  closeModal('job-modal');
  showToast(t('job_saved'),'success');
  renderAll();
}

function deleteJob(id){
  if(!confirm(t('confirm_delete_job'))) return;
  state.jobs = state.jobs.filter(j=>j.id!==id);
  saveData();
  renderAll();
}

// Change status from the card (without opening the modal) — planned → in_progress, cancel, etc.
function setJobStatus(id, newStatus){
  const job = state.jobs.find(j=>j.id===id);
  if(!job) return;
  const allowed = {planned:1,in_progress:1,done:1,cancelled:1};
  if(!allowed[newStatus]) return;
  job.status = newStatus;
  job.updatedAt = new Date().toISOString();
  saveData();
  renderAll();
}

// Toggle a single task directly from the card (without opening the modal)
function toggleJobTask(id, idx){
  const job = state.jobs.find(j=>j.id===id);
  if(!job || !job.tasks || !job.tasks[idx]) return;
  job.tasks[idx].done = !job.tasks[idx].done;
  job.updatedAt = new Date().toISOString();
  saveData();
  renderAll();
}

// Konverze job → record + posun stavu na 'done'
// Opens the record modal pre-filled (category 'Servis a opravy', description = task
// list, price = estimatedCost, date = endDate||startDate). After the record is
// saved the job moves to 'done' (the record becomes the single source of truth for cost).
function convertJobToRecord(id){
  const job = state.jobs.find(j=>j.id===id);
  if(!job) return;
  const cs = state.lang==='cs';

  // Move the job to 'done' right away (it stays in the „Done“ section)
  job.status = 'done';
  if(!job.endDate) job.endDate = new Date().toISOString().slice(0,10);
  job.updatedAt = new Date().toISOString();

  // Pre-fill the record modal
  openRecordModal();
  const carSel = document.getElementById('r-car');
  if(carSel) carSel.value = job.carId;
  // Category: 'Servis a opravy' (canonical CS key, see CATEGORIES.cs)
  const catSel = document.getElementById('r-cat');
  if(catSel) catSel.value = 'Servis a opravy';
  // Date
  setDateTriple('r-date', job.endDate || job.startDate);
  // Description: shop + task list
  const tasksText = (job.tasks||[]).map(tk=>tk.text).filter(Boolean).join(', ');
  const descParts = [];
  if(job.shop) descParts.push(job.shop);
  if(tasksText) descParts.push(tasksText);
  const descEl = document.getElementById('r-desc');
  if(descEl) descEl.value = descParts.join(' — ').slice(0,200);
  // Cost
  if(job.estimatedCost){
    document.getElementById('r-qty').value = 1;
    document.getElementById('r-price').value = job.estimatedCost;
  }
  // Note
  if(job.notes){
    const noteEl = document.getElementById('r-note');
    if(noteEl) noteEl.value = job.notes;
  }
  // Odometer — pre-fill the current max odo (user can adjust)
  const odoEl = document.getElementById('r-odo');
  if(odoEl && !odoEl.value) odoEl.value = getMaxOdo(job.carId) || '';

  saveData(); // persist the job status change even without confirming the record
  showToast(t('job_converted'),'success');
}

// ─── MODALS ──────────────────────────────────────────────────
function openModal(id){
  document.getElementById(id).classList.add('open');
  // Auto-focus navigace pro triple date inputy
  document.getElementById(id).querySelectorAll('.date-triple').forEach(wrap=>{
    const prefix=wrap.id.replace('-wrap','');
    initDateTripleNav(prefix);
  });
}
function closeModal(id){document.getElementById(id).classList.remove('open')}

function openRecordModal(recordId){
  state.editingRecordId=recordId||null;
  const rec=recordId?state.records.find(r=>r.id===recordId):null;
  document.getElementById('record-modal-title').textContent=rec?t('edit_record'):t('new_record');
  const carSel=document.getElementById('r-car');
  carSel.innerHTML=state.cars.map(c=>`<option value="${esc(c.id)}" ${(rec?rec.carId:state.currentCarId)===c.id?'selected':''}>${esc(c.make||'')} ${esc(c.model||c.name||'')} ${c.plate?'('+esc(c.plate)+')':''}</option>`).join('');
  const catSel=document.getElementById('r-cat');
  // New record: first option is an empty placeholder, user must pick one.
  // Edit: pre-selects the record's existing category.
  const placeholderOpt = rec
    ? ''
    : `<option value="" disabled selected hidden>${state.lang==='cs'?'— Vyberte kategorii —':'— Select category —'}</option>`;
  catSel.innerHTML = placeholderOpt +
    CATEGORIES[state.lang].map((c,i)=>`<option value="${CATEGORIES.cs[i]}" ${rec&&rec.cat===CATEGORIES.cs[i]?'selected':''}>${c}</option>`).join('');
  const today=new Date().toISOString().slice(0,10);
  setDateTriple('r-date', rec?.date||today);
  document.getElementById('r-odo').value=rec?.odo||getMaxOdo(state.currentCarId)||'';
  document.getElementById('r-desc').value=rec?.desc||'';
  document.getElementById('r-qty').value=rec?.qty??1;
  document.getElementById('r-price').value=rec?.price??'';
  document.getElementById('r-note').value=rec?.note||'';
  document.getElementById('record-errors').innerHTML='';
  openModal('record-modal');
}

function saveRecord(){
  const errors=[];
  const date=getDateTriple('r-date');
  const odo=parseFloat(document.getElementById('r-odo').value);
  const desc=document.getElementById('r-desc').value.trim();
  const cat=document.getElementById('r-cat').value;
  const carId=document.getElementById('r-car').value;
  const qty=parseFloat(document.getElementById('r-qty').value);
  const price=parseFloat(document.getElementById('r-price').value)||0;
  const note=document.getElementById('r-note').value.trim();
  if(!date)errors.push(t('date')+': neplatné nebo neúplné datum');
  if(!desc)errors.push(t('desc')+': '+t('required_field'));
  if(!cat)errors.push(t('cat')+': '+(state.lang==='cs'?'vyberte kategorii':'please select a category'));
  if(isNaN(qty)||qty<=0)errors.push(t('qty')+': '+t('required_field'));
  if(errors.length){document.getElementById('record-errors').innerHTML=errors.map(e=>`<div class="form-error">${e}</div>`).join('');return;}
  if(state.editingRecordId){
    const idx=state.records.findIndex(r=>r.id===state.editingRecordId);
    state.records[idx]={...state.records[idx],date,odo,desc,cat,carId,qty,price,note,updatedAt:new Date().toISOString()};
  }else{
    state.records.push({id:uid(),carId,date,odo,desc,cat,qty,price,note,createdAt:new Date().toISOString()});
  }
  saveData();closeModal('record-modal');showToast(t('save'),'success');renderAll();
}

function deleteRecord(id){
  if(!confirm(t('confirm_delete')))return;
  if(state.selectedRecordId===id) state.selectedRecordId=null;
  state.records=state.records.filter(r=>r.id!==id);saveData();renderAll();
}

// ─── FUEL MODAL ──────────────────────────────────────────────
function openFuelModal(fuelId){
  state.editingFuelId=fuelId||null;
  const f=fuelId?state.fuels.find(x=>x.id===fuelId):null;
  document.getElementById('fuel-modal-title').textContent=f?(state.lang==='cs'?'Upravit tankování':'Edit fuel entry'):(state.lang==='cs'?'Nové tankování':'New fuel entry');
  const carSel=document.getElementById('f-car');
  carSel.innerHTML=state.cars.map(c=>`<option value="${esc(c.id)}" ${(f?f.carId:state.currentCarId)===c.id?'selected':''}>${esc(c.make||'')} ${esc(c.model||c.name||'')} ${c.plate?'('+esc(c.plate)+')':''}</option>`).join('');
  populateFuelTypes(f?f.carId:state.currentCarId, f?.fuelTypeId);
  const todayF=new Date().toISOString().slice(0,10);
  setDateTriple('f-date', f?.date||todayF);
  document.getElementById('f-odo').value=f?.odo||getMaxOdo(state.currentCarId)||'';
  document.getElementById('f-liters').value=f?.liters||'';
  document.getElementById('f-cost').value=f?.cost||'';
  document.getElementById('f-full').checked=f?.fullTank??true;
  document.getElementById('f-note').value=f?.note||'';
  document.getElementById('f-full-label').textContent=state.lang==='cs'?'Plná nádrž':'Full tank';
  document.getElementById('fuel-errors').innerHTML='';
  document.getElementById('fuel-calc').style.display='none';
  // Live calc — attach oninput directly on the elements (avoids duplicate listeners from addEventListener)
  const fLiters=document.getElementById('f-liters');
  const fCost=document.getElementById('f-cost');
  fLiters.oninput=updateFuelCalc;
  fCost.oninput=updateFuelCalc;
  document.getElementById('f-car').onchange=function(){populateFuelTypes(this.value,null);};
  openModal('fuel-modal');
}

function populateFuelTypes(carId,selectedId){
  const opts=getFuelOptions(carId);
  const sel=document.getElementById('f-fueltype');
  sel.innerHTML=opts.map(o=>`<option value="${o.id}" ${o.id===selectedId?'selected':''}>${state.lang==='cs'?o.cs:o.en}</option>`).join('');
}

function updateFuelCalc(){
  const liters=parseFloat(document.getElementById('f-liters').value)||0;
  const cost=parseFloat(document.getElementById('f-cost').value)||0;
  const calc=document.getElementById('fuel-calc');
  if(liters>0&&cost>0){
    const ppl=cost/liters;
    calc.textContent=(state.lang==='cs'?'Cena za litr: ':'Price per litre: ')+fmtNum(ppl,2)+' Kč/l';
    calc.style.display='block';
  }else{calc.style.display='none';}
}

function saveFuel(){
  const errors=[];
  const date=getDateTriple('f-date');
  const odo=parseFloat(document.getElementById('f-odo').value)||0;
  const carId=document.getElementById('f-car').value;
  const fuelTypeId=document.getElementById('f-fueltype').value;
  const liters=parseFloat(document.getElementById('f-liters').value)||0;
  const cost=parseFloat(document.getElementById('f-cost').value)||0;
  const fullTank=document.getElementById('f-full').checked;
  const note=document.getElementById('f-note').value.trim();
  if(!date)errors.push(t('date')+': neplatné nebo neúplné datum');
  const positiveNumber=state.lang==='cs'?'zadejte kladné číslo':'enter a positive number';
  if(!Number.isFinite(liters)||liters<=0)errors.push(t('liters')+': '+positiveNumber);
  if(!Number.isFinite(cost)||cost<=0)errors.push(t('total_price')+': '+positiveNumber);
  if(errors.length){document.getElementById('fuel-errors').innerHTML=errors.map(e=>`<div class="form-error">${e}</div>`).join('');return;}
  if(state.editingFuelId){
    const idx=state.fuels.findIndex(f=>f.id===state.editingFuelId);
    state.fuels[idx]={...state.fuels[idx],date,odo,carId,fuelTypeId,liters,cost,fullTank,note,updatedAt:new Date().toISOString()};
  }else{
    state.fuels.push({id:uid(),carId,date,odo,fuelTypeId,liters,cost,fullTank,note,createdAt:new Date().toISOString()});
  }
  saveData();closeModal('fuel-modal');showToast(t('save'),'success');renderAll();
}

function deleteFuel(id){
  if(!confirm(t('confirm_delete')))return;
  state.fuels=state.fuels.filter(f=>f.id!==id);saveData();renderAll();
}

// ─── CAR MODAL ───────────────────────────────────────────────
// ─── TYRE HELPERS ────────────────────────────────────────────
// Allowed speed indexes (per ETRTO standard)
const TYRE_SPEED_INDEXES = new Set(['F','G','J','K','L','M','N','P','Q','R','S','T','H','U','V','W','Y','Z','ZR']);

// Generuje HTML pole pro jednu sadu pneumatik (summer/winter/allseason)

function validateSpeedIndex(el){
  const val = el.value.toUpperCase().replace(/[^A-Z]/g,'');
  el.value = val;
  const valid = !val || TYRE_SPEED_INDEXES.has(val);
  el.style.borderColor = valid ? '' : 'var(--red)';
  el.title = valid ? '' : (state.lang==='cs'?'Neplatný rychlostní index':'Invalid speed index');
}

function toggleTyreMode(){
  const allSeason = document.getElementById('c-tyre-allseason').checked;
  document.getElementById('tyre-seasonal').style.display = allSeason ? 'none' : '';
  document.getElementById('tyre-allseason').style.display = allSeason ? '' : 'none';
  const lbl = document.getElementById('c-tyre-mode-label');
  const cs = state.lang==='cs';
  lbl.textContent = allSeason
    ? (cs?'Celoroční pneumatiky':'All-season tyres')
    : (cs?'Sezónní pneumatiky (letní + zimní)':'Seasonal tyres (summer + winter)');
}

// Read data for a single axle from the form (axle: 'front' or 'rear')
function getTyreAxle(set, axle){
  const g = id => document.getElementById(`c-tyre-${set}-${axle}-${id}`)?.value||'';
  const width=parseInt(g('width'))||null;
  const aspect=parseInt(g('aspect'))||null;
  const rim=parseInt(g('rim'))||null;
  const load=parseInt(g('load'))||null;
  const speed=g('speed').toUpperCase().trim()||null;
  const plow=parseFloat(g('plow'))||null;
  const phigh=parseFloat(g('phigh'))||null;
  if(!width&&!aspect&&!rim&&!load&&!speed&&!plow&&!phigh) return null;
  return {width,aspect,rim,load,speed,plow,phigh};
}

// Read the whole set (front + rear) from the form
function getTyreSet(set){
  const sameEl = document.getElementById(`c-tyre-${set}-same`);
  const same = sameEl ? sameEl.checked : true;
  const front = getTyreAxle(set, 'front');
  const rear  = same ? null : getTyreAxle(set, 'rear');
  const mfgDate = document.getElementById(`c-tyre-${set}-mfgdate`)?.value.trim()||null;
  if(!front && !rear && !mfgDate) return null;
  return {same, front, rear, ...(mfgDate?{mfgDate}:{})};
}

// Write data for a single axle into the form
function setTyreAxle(set, axle, data){
  if(!data) return;
  const fields = ['width','aspect','rim','load','speed','plow','phigh'];
  fields.forEach(id => {
    const el = document.getElementById(`c-tyre-${set}-${axle}-${id}`);
    if(el) el.value = data[id]||'';
  });
}

// Write the whole set (front + rear) into the form.
// Supports the legacy format (data.width directly on root) for backward compatibility.
function setTyreSet(set, data){
  if(!data) return;
  // Detect legacy format: data has width/aspect/rim directly (no front/rear)
  const isLegacy = data.width !== undefined || data.aspect !== undefined;
  if(isLegacy){
    // Legacy format → apply as front, leave rear empty, same=true
    setTyreAxle(set, 'front', data);
    const sameEl = document.getElementById(`c-tyre-${set}-same`);
    if(sameEl) sameEl.checked = true;
    toggleTyreSame(set);
    return;
  }
  // New format
  const sameEl = document.getElementById(`c-tyre-${set}-same`);
  if(sameEl) sameEl.checked = data.same !== false;
  toggleTyreSame(set);
  setTyreAxle(set, 'front', data.front);
  if(!data.same) setTyreAxle(set, 'rear', data.rear);
  const mfgEl = document.getElementById(`c-tyre-${set}-mfgdate`);
  if(mfgEl) mfgEl.value = data.mfgDate||'';
}

// Format a single axle as a string: "235/45 R17 97Y 2.2/2.5 bar"
function tyreAxleSummary(a){
  if(!a) return '';
  const parts=[];
  if(a.width&&a.aspect&&a.rim) parts.push(`${a.width}/${a.aspect} R${a.rim}`);
  else if(a.width) parts.push(`${a.width}`);
  if(a.load||a.speed) parts.push(`${a.load||''}${a.speed||''}`);
  if(a.plow||a.phigh) parts.push(`${a.plow||'?'}/${a.phigh||'?'} bar`);
  return parts.join(' ');
}

// Format the whole set — returns a string or {front, rear} object for display.
// Supports the legacy format (width directly on root).
function tyreSummary(t){
  if(!t) return '';
  // Legacy format — data directly on the root object
  if(t.width !== undefined || t.aspect !== undefined) return tyreAxleSummary(t);
  // New format
  const f = tyreAxleSummary(t.front);
  const r = tyreAxleSummary(t.rear);
  if(t.same || !r) return f; // front = rear, return a single string
  if(!f) return r;
  return {front: f, rear: r}; // object for multi-line display
}

// Toggle rear-axle visibility based on the “Front = rear” toggle
function toggleTyreSame(set){
  const sameEl  = document.getElementById(`c-tyre-${set}-same`);
  const rearDiv = document.getElementById(`c-tyre-${set}-rear-section`);
  const lbl     = document.getElementById(`c-tyre-${set}-same-label`);
  if(!sameEl || !rearDiv) return;
  const same = sameEl.checked;
  rearDiv.style.display = same ? 'none' : '';
  if(lbl) lbl.textContent = same
    ? (state.lang==='cs' ? 'Přední = zadní (stejné)' : 'Front = rear (identical)')
    : (state.lang==='cs' ? 'Přední ≠ zadní (různé)'  : 'Front ≠ rear (different)');
}

function renderTyreTab(car){
  const cs = state.lang==='cs';
  const allSeason = car?.tyreAllSeason||false;

  // Helper: fields for one axle (axle = 'front' | 'rear')
  const axleFields = (set, axle, plow_ph='2.2', phigh_ph='2.5') => `
    <div class="form-group">
      <label class="form-label">${cs?'Šířka (mm)':'Width (mm)'}</label>
      <input type="number" class="form-input" id="c-tyre-${set}-${axle}-width" placeholder="235" min="100" max="455" step="5">
    </div>
    <div class="form-group">
      <label class="form-label">${cs?'Výškový profil (%)':'Aspect ratio (%)'}</label>
      <input type="number" class="form-input" id="c-tyre-${set}-${axle}-aspect" placeholder="45" min="20" max="90">
    </div>
    <div class="form-group">
      <label class="form-label">${cs?'Průměr ráfku R':'Rim R'}</label>
      <input type="number" class="form-input" id="c-tyre-${set}-${axle}-rim" placeholder="17" min="10" max="26">
    </div>
    <div class="form-group">
      <label class="form-label">${cs?'Hmotnostní index':'Load index'}</label>
      <input type="number" class="form-input" id="c-tyre-${set}-${axle}-load" placeholder="97" min="50" max="130">
    </div>
    <div class="form-group">
      <label class="form-label">${cs?'Rychlostní index':'Speed index'}</label>
      <input type="text" class="form-input" id="c-tyre-${set}-${axle}-speed" placeholder="Y" maxlength="2"
        style="text-transform:uppercase" data-oninput="validateSpeedIndex">
    </div>
    <div class="form-group">
      <label class="form-label">${cs?'Tlak – nízká zátěž (bar)':'Pressure – low load (bar)'}</label>
      <input type="number" class="form-input" id="c-tyre-${set}-${axle}-plow" placeholder="${plow_ph}" min="1.5" max="4.5" step="0.1">
    </div>
    <div class="form-group">
      <label class="form-label">${cs?'Tlak – vysoká zátěž (bar)':'Pressure – high load (bar)'}</label>
      <input type="number" class="form-input" id="c-tyre-${set}-${axle}-phigh" placeholder="${phigh_ph}" min="1.5" max="4.5" step="0.1">
    </div>
    <div class="form-group"></div>`;

  // Whole section for one set: front axle + toggle + rear axle
  const setSection = (set, isSame) => `
    <div class="form-section-label full" style="margin-top:4px;border-left-color:var(--text2)">
      ${cs?'Přední náprava':'Front axle'}
    </div>
    ${axleFields(set,'front')}
    <div class="form-group full" style="margin:4px 0 2px;">
      <div class="toggle-wrap">
        <label class="toggle">
          <input type="checkbox" id="c-tyre-${set}-same" ${isSame?'checked':''}
            data-onchange="toggleTyreSame" data-set="${set}">
          <span class="toggle-slider"></span>
        </label>
        <span class="toggle-label" id="c-tyre-${set}-same-label">
          ${isSame
            ? (cs?'Přední = zadní (stejné)':'Front = rear (identical)')
            : (cs?'Přední ≠ zadní (různé)':'Front ≠ rear (different)')}
        </span>
      </div>
    </div>
    <div id="c-tyre-${set}-rear-section" style="display:${isSame?'none':''}; grid-column:1/-1;">
      <div class="form-grid">
        <div class="form-section-label full" style="border-left-color:var(--text3)">
          ${cs?'Zadní náprava':'Rear axle'}
        </div>
        ${axleFields(set,'rear','2.4','2.7')}
      </div>
    </div>
    <div class="form-group full" style="margin-top:6px;">
      <label class="form-label">${cs?'Datum výroby pneumatik':'Tyre manufacture date'}</label>
      <input type="text" class="form-input" id="c-tyre-${set}-mfgdate"
        placeholder="${cs?'např. 2023 nebo týen/rok: 2350':'e.g. 2023 or week/year: 2350'}"
        style="font-family:var(--font-mono)" maxlength="20">
    </div>`;

  // Determine the default 'same' flag for each set
  const getSame = (set) => {
    const d = car?.tyres?.[set];
    if(!d) return true;               // empty set → same=true
    if(d.width !== undefined) return true; // legacy format → same=true
    return d.same !== false;
  };

  const tab = document.getElementById('car-tab-tyres');
  tab.innerHTML = `
    <div class="form-grid">
      <div class="form-group full" style="margin-bottom:4px;">
        <div class="toggle-wrap">
          <label class="toggle">
            <input type="checkbox" id="c-tyre-allseason" ${allSeason?'checked':''} data-onchange="toggleTyreMode">
            <span class="toggle-slider"></span>
          </label>
          <span class="toggle-label" id="c-tyre-mode-label">
            ${allSeason?(cs?'Celoroční pneumatiky':'All-season tyres'):(cs?'Sezónní pneumatiky (letní + zimní)':'Seasonal tyres (summer + winter)')}
          </span>
        </div>
      </div>
    </div>

    <div id="tyre-seasonal" style="display:${allSeason?'none':''}">
      <div class="form-grid" style="margin-top:6px;">
        <div class="form-section-label full">${cs?'Letní pneumatiky':'Summer tyres'}</div>
        ${setSection('summer', getSame('summer'))}
        <div class="form-section-label full" style="margin-top:8px;">${cs?'Zimní pneumatiky':'Winter tyres'}</div>
        ${setSection('winter', getSame('winter'))}
      </div>
    </div>

    <div id="tyre-allseason" style="display:${allSeason?'':'none'}">
      <div class="form-grid" style="margin-top:6px;">
        <div class="form-section-label full">${cs?'Celoroční pneumatiky':'All-season tyres'}</div>
        ${setSection('allseason', getSame('allseason'))}
      </div>
    </div>`;

  // Fill with values from the existing record
  if(car?.tyres){
    ['summer','winter','allseason'].forEach(set=>{
      if(car.tyres[set]) setTyreSet(set, car.tyres[set]);
    });
  }
}

function openCarEdit(carId){
  state.editingCarId = carId || null;
  state.editReturnPage = state.currentPage || 'fleet';
  state.openSection = 'basic';
  // Initialise drivetrain state from the existing vehicle
  const _editCar = carId ? getCar(carId) : null;
  _carEditDrivetrain = {hasAutomatic: _editCar?.hasAutomatic||false, has4x4: _editCar?.has4x4||false};
  if(carId){
    // Existing vehicle → inline edit page
    state.currentCarId = carId;
    showPage('vehicle-edit');
  } else {
    // New vehicle → wizard
    state.wizardStep = 1;
    showPage('vehicle-wizard');
  }
}

// Show / hide the sale-price + URL fields based on the current status (only when for_sale)
function toggleSaleFields(){
  const sel = document.getElementById('c-status');
  const isSale = sel && sel.value==='for_sale';
  const p = document.getElementById('c-sale-price-grp');
  const u = document.getElementById('c-sale-url-grp');
  if(p) p.style.display = isSale ? '' : 'none';
  if(u) u.style.display = isSale ? '' : 'none';
}

// ── Drivetrain features (automatic gearbox / 4x4 drive) ──

// Save the current state of the drivetrain toggles (called from onchange handlers)
function saveCarEditDrivetrain(){
  const cs=state.lang==='cs';
  const autoEl=document.getElementById('c-has-automatic');
  const x4El=document.getElementById('c-has-4x4');
  const hasAuto=autoEl?.checked||false;
  const has4x4=x4El?.checked||false;
  _carEditDrivetrain.hasAutomatic=hasAuto;
  _carEditDrivetrain.has4x4=has4x4;
  // Synchronizace i se wizard draftem
  _wizardDraftData['_hasAutomatic']=hasAuto;
  _wizardDraftData['_has4x4']=has4x4;
  // Refresh toggle labels
  const autoText=document.getElementById('c-has-automatic-text');
  const x4Text=document.getElementById('c-has-4x4-text');
  if(autoText){autoText.textContent=hasAuto?(cs?'Ano':'Yes'):(cs?'Ne':'No');autoText.style.color=hasAuto?'var(--green)':'';}
  if(x4Text){x4Text.textContent=has4x4?(cs?'Ano':'Yes'):(cs?'Ne':'No');x4Text.style.color=has4x4?'var(--green)':'';}
}

// Returns the HTML string for the "Basic info" section (including drivetrain toggles)
function buildBasicSectionForm(cs){
  return `<div class='form-grid'>
  <div class='form-group'>
    <label class='form-label required'>${cs?'Značka':'Make'}</label>
    <div class='ac-wrap' id='ac-make-wrap'>
      <input type='text' class='form-input' id='c-make' placeholder='Škoda' autocomplete='off'
        data-oninput="acFilter" data-field="make" data-onfocus="acFilter" data-onblur="acHide"
        data-onkeydown="acKey">
      <div class='ac-dropdown' id='ac-make-list' style='display:none'></div>
    </div>
  </div>
  <div class='form-group'>
    <label class='form-label required'>Model</label>
    <div class='ac-wrap' id='ac-model-wrap'>
      <input type='text' class='form-input' id='c-model' placeholder='Octavia' autocomplete='off'
        data-oninput="acFilter" data-field="model" data-onfocus="acFilter" data-onblur="acHide"
        data-onkeydown="acKey">
      <div class='ac-dropdown' id='ac-model-list' style='display:none'></div>
    </div>
  </div>
  <div class='form-group'><label class='form-label'>${cs?'Rok výroby':'Year'}</label><input type='number' class='form-input' id='c-year' placeholder='2008' min='1900' max='2099'></div>
  <div class='form-group'><label class='form-label'>SPZ</label><input type='text' class='form-input' id='c-plate' maxlength='16' placeholder='1Z3 4567' style='text-transform:uppercase'></div>
  <div class='form-group full span2'><label class='form-label'>VIN</label><div style='display:flex;gap:6px;align-items:center'><input type='text' class='form-input' id='c-vin' maxlength='32' placeholder='TMBBG61Z982...' style='text-transform:uppercase;flex:1'><button type='button' class='row-btn' data-action='copyVin' title='${cs?'Kopírovat VIN':'Copy VIN'}'>📋</button></div></div>
  <div class='form-group'>
    <label class='form-label required'>${cs?'Typ paliva':'Fuel type'}</label>
    <select class='form-select' id='c-fueltype'>
      <option value='' disabled selected hidden>${cs?'Vyberte':'Select'}</option>
      <option value='petrol'>${cs?'Benzín':'Petrol'}</option>
      <option value='diesel'>Diesel</option>
      <option value='lpg'>LPG</option>
      <option value='electric'>${cs?'Elektro':'Electric'}</option>
      <option value='hybrid'>Hybrid</option>
      <option value='phev'>Plug-in Hybrid (PHEV)</option>
    </select>
  </div>
  <div class='form-group'>
    <label class='form-label required' id='c-status-label'>${cs?'Stav':'Status'}</label>
    <select class='form-select' id='c-status' data-onchange="toggleSaleFields" required>
      <option value="">${esc(t('car_status_placeholder'))}</option>
      ${CAR_STATUSES.map(s=>`<option value="${s}">${esc(t('car_status_'+s))}</option>`).join('')}
    </select>
  </div>
  <div class='form-group'>
    <label class='form-label' id='c-class-label'>${cs?'Klasifikace':'Classification'}</label>
    <select class='form-select' id='c-classification'>
      ${CAR_CLASSIFICATIONS.map(cl=>`<option value="${cl}">${esc(t('car_class_'+cl))}</option>`).join('')}
    </select>
  </div>
  <div class='form-group' id='c-sale-price-grp' style='display:none'>
    <label class='form-label'>${cs?'Po\u017eadovan\u00e1 cena':'Asking price'}</label>
    <input type='number' class='form-input' id='c-sale-price' min='0' step='1000' placeholder='${cs?'CZK':'CZK'}'>
  </div>
  <div class='form-group full' id='c-sale-url-grp' style='display:none'>
    <label class='form-label'>${cs?'URL inzer\u00e1tu':'Listing URL'}</label>
    <input type='url' class='form-input' id='c-sale-url' maxlength='500' placeholder='https://...'>
  </div>
  <div class='form-group'>
    <label class='form-label'>${cs?'Automatická převodovka':'Automatic gearbox'}</label>
    <div class='toggle-wrap' style='margin-top:4px'>
      <label class='toggle'><input type='checkbox' id='c-has-automatic' data-onchange="saveCarEditDrivetrain"><span class='toggle-slider'></span></label>
      <span class='toggle-label' id='c-has-automatic-text'>${cs?'Ne':'No'}</span>
    </div>
  </div>
  <div class='form-group'>
    <label class='form-label'>${cs?'Pohon 4×4':'4×4 drive'}</label>
    <div class='toggle-wrap' style='margin-top:4px'>
      <label class='toggle'><input type='checkbox' id='c-has-4x4' data-onchange="saveCarEditDrivetrain"><span class='toggle-slider'></span></label>
      <span class='toggle-label' id='c-has-4x4-text'>${cs?'Ne':'No'}</span>
    </div>
  </div>
  <div class='form-group'><label class='form-label'>${cs?'Počáteční km':'Start odometer'}</label><input type='number' class='form-input' id='c-startodo' placeholder='243927'></div>
  <div class='form-group'>
    <label class='form-label'>${cs?'Datum pořízení':'Date acquired'}</label>
    <div class='date-triple' id='c-acquired-wrap'>
      <input type='number' class='dt-d' id='c-acquired-d' placeholder='DD' min='1' max='31'>
      <span class='dt-sep'>.</span><input type='number' class='dt-m' id='c-acquired-m' placeholder='MM' min='1' max='12'>
      <span class='dt-sep'>.</span><input type='number' class='dt-y' id='c-acquired-y' placeholder='RRRR' min='1900' max='2099'>
    </div>
  </div>
  <div class='form-group'>
    <label class='form-label'>${cs?'Datum vyřazení':'Decommissioned'}</label>
    <div class='date-triple' id='c-decommissioned-wrap'>
      <input type='number' class='dt-d' id='c-decommissioned-d' placeholder='DD' min='1' max='31'>
      <span class='dt-sep'>.</span><input type='number' class='dt-m' id='c-decommissioned-m' placeholder='MM' min='1' max='12'>
      <span class='dt-sep'>.</span><input type='number' class='dt-y' id='c-decommissioned-y' placeholder='RRRR' min='1900' max='2099'>
    </div>
  </div>
  <div class='form-group full'>
    <label class='form-label'>${cs?'Barva':'Color'}</label>
    <div style='display:flex;gap:8px;flex-wrap:wrap;margin-top:4px' id='color-picker'>
      <span class='color-swatch' style='background:#e8c547' data-color='#e8c547'></span>
      <span class='color-swatch' style='background:#ff6b35' data-color='#ff6b35'></span>
      <span class='color-swatch' style='background:#4caf82' data-color='#4caf82'></span>
      <span class='color-swatch' style='background:#5b8dee' data-color='#5b8dee'></span>
      <span class='color-swatch' style='background:#b05be8' data-color='#b05be8'></span>
      <span class='color-swatch' style='background:#e05c5c' data-color='#e05c5c'></span>
      <span class='color-swatch' style='background:#7a5230' data-color='#7a5230'></span>
      <span class='color-swatch' style='background:#c8956a' data-color='#c8956a'></span>
      <span class='color-swatch' style='background:#e8e4d8' data-color='#e8e4d8'></span>
      <span class='color-swatch' style='background:#2a2a2a;border:1px solid #555' data-color='#2a2a2a'></span>
      <span class='color-swatch' style='background:#aaa' data-color='#aaaaaa'></span>
    </div>
  </div>
</div>`;
}

// Returns HTML string for the "Documents & dates" section (STK, Emissions, POV,
// Comprehensive insurance, Roadside assistance, Motorway vignette). Shared
// between the vehicle edit page and the new-vehicle wizard step 2.
function buildDocsSectionForm(cs){
  const L = {
    stk:        cs?'STK – Technická prohlídka':'MOT / STK – Technical inspection',
    emission:   cs?'Emise – Měření emisí':'Emissions check',
    pov:        cs?'POV – Povinné ručení':'Liability insurance',
    ins:        cs?'Havarijní pojištění':'Comprehensive insurance',
    assist:     cs?'Asistenční služby':'Roadside assistance',
    vignette:   cs?'Dálniční známka':'Motorway vignette',
    validUntil: cs?'Platnost do':'Valid until',
    warnDays:   cs?'Varovat (dní předem)':'Warn (days ahead)',
    yearPh:     cs?'RRRR':'YYYY',
  };
  return `
<div class='form-grid'>
  <div class='form-section-label'>${L.stk}</div>
  <div class='form-group'><label class='form-label'>${L.validUntil}</label>
    <div class='date-triple' id='c-stk-wrap'>
      <input type='number' class='dt-d' id='c-stk-d' placeholder='DD' min='1' max='31'>
      <span class='dt-sep'>.</span><input type='number' class='dt-m' id='c-stk-m' placeholder='MM' min='1' max='12'>
      <span class='dt-sep'>.</span><input type='number' class='dt-y' id='c-stk-y' placeholder='${L.yearPh}' min='1900' max='2099'>
    </div>
  </div>
  <div class='form-group'><label class='form-label'>${L.warnDays}</label><input type='number' class='form-input' id='c-stk-warn' value='30'></div>
  <div class='form-section-label'>${L.emission}</div>
  <div class='form-group'><label class='form-label'>${L.validUntil}</label>
    <div class='date-triple' id='c-emission-wrap'>
      <input type='number' class='dt-d' id='c-emission-d' placeholder='DD' min='1' max='31'>
      <span class='dt-sep'>.</span><input type='number' class='dt-m' id='c-emission-m' placeholder='MM' min='1' max='12'>
      <span class='dt-sep'>.</span><input type='number' class='dt-y' id='c-emission-y' placeholder='${L.yearPh}' min='1900' max='2099'>
    </div>
  </div>
  <div class='form-group'><label class='form-label'>${L.warnDays}</label><input type='number' class='form-input' id='c-emission-warn' value='30'></div>
  <div class='form-section-label'>${L.pov}</div>
  <div class='form-group'><label class='form-label'>${L.validUntil}</label>
    <div class='date-triple' id='c-pov-wrap'>
      <input type='number' class='dt-d' id='c-pov-d' placeholder='DD' min='1' max='31'>
      <span class='dt-sep'>.</span><input type='number' class='dt-m' id='c-pov-m' placeholder='MM' min='1' max='12'>
      <span class='dt-sep'>.</span><input type='number' class='dt-y' id='c-pov-y' placeholder='${L.yearPh}' min='1900' max='2099'>
    </div>
  </div>
  <div class='form-group'><label class='form-label'>${L.warnDays}</label><input type='number' class='form-input' id='c-pov-warn' value='30'></div>
  <div class='form-section-label'>${L.ins}</div>
  <div class='form-group'><label class='form-label'>${L.validUntil}</label>
    <div class='date-triple' id='c-ins-wrap'>
      <input type='number' class='dt-d' id='c-ins-d' placeholder='DD' min='1' max='31'>
      <span class='dt-sep'>.</span><input type='number' class='dt-m' id='c-ins-m' placeholder='MM' min='1' max='12'>
      <span class='dt-sep'>.</span><input type='number' class='dt-y' id='c-ins-y' placeholder='${L.yearPh}' min='1900' max='2099'>
    </div>
  </div>
  <div class='form-group'><label class='form-label'>${L.warnDays}</label><input type='number' class='form-input' id='c-ins-warn' value='30'></div>
  <div class='form-section-label'>${L.assist}</div>
  <div class='form-group'><label class='form-label'>${L.validUntil}</label>
    <div class='date-triple' id='c-assist-wrap'>
      <input type='number' class='dt-d' id='c-assist-d' placeholder='DD' min='1' max='31'>
      <span class='dt-sep'>.</span><input type='number' class='dt-m' id='c-assist-m' placeholder='MM' min='1' max='12'>
      <span class='dt-sep'>.</span><input type='number' class='dt-y' id='c-assist-y' placeholder='${L.yearPh}' min='1900' max='2099'>
    </div>
  </div>
  <div class='form-group'><label class='form-label'>${L.warnDays}</label><input type='number' class='form-input' id='c-assist-warn' value='30'></div>
  <div class='form-section-label'>${L.vignette}</div>
  <div class='form-group'><label class='form-label'>${L.validUntil}</label>
    <div class='date-triple' id='c-vignette-wrap'>
      <input type='number' class='dt-d' id='c-vignette-d' placeholder='DD' min='1' max='31'>
      <span class='dt-sep'>.</span><input type='number' class='dt-m' id='c-vignette-m' placeholder='MM' min='1' max='12'>
      <span class='dt-sep'>.</span><input type='number' class='dt-y' id='c-vignette-y' placeholder='${L.yearPh}' min='1900' max='2099'>
    </div>
  </div>
  <div class='form-group'><label class='form-label'>${L.warnDays}</label><input type='number' class='form-input' id='c-vignette-warn' value='30'></div>
</div>`;
}

// Returns the HTML string for the "Service" section (with conditional gearbox and 4x4 subsections)
function buildServiceSectionForm(cs, hasAutomatic, has4x4){
  const showAuto=hasAutomatic?'':'none';
  const show4x4=has4x4?'':'none';
  return `
<div class='form-grid'>
  <div class='form-section-label'>${cs?'Výměna motorového oleje':'Engine oil change'}</div>
  <div class='form-group'><label class='form-label'>${cs?'Interval (km)':'Interval (km)'}</label><input type='number' class='form-input' id='c-oil-interval' placeholder='10000'></div>
  <div class='form-group'><label class='form-label'>${cs?'Naposledy při (km)':'Last done (km)'}</label><input type='number' class='form-input' id='c-oil-last' placeholder='245448'></div>
  <div class='form-group'><label class='form-label'>${cs?'Varovat (km zbývá)':'Warn (km left)'}</label><input type='number' class='form-input' id='c-oil-warn' placeholder='1000' value='1000'></div>
  <div class='form-group'><label class='form-label'>${cs?'Typ motorového oleje':'Engine oil type'}</label><input type='text' class='form-input' id='c-oil-type' maxlength='100' placeholder='5W-30 Longlife'></div>
  <div class='form-section-label' id='gearbox-section-label' style='display:${showAuto}'>
    ${cs?'Výměna oleje v převodovce':'Gearbox oil change'}
    <span style='display:block;font-weight:400;color:var(--text3);font-size:.7rem;margin-top:1px'>${cs?'automatická převodovka':'automatic gearbox'}</span>
  </div>
  <div class='form-group' id='c-gearbox-int-grp' style='display:${showAuto}'><label class='form-label'>${cs?'Interval (km)':'Interval (km)'}</label><input type='number' class='form-input' id='c-gearbox-oil-interval' placeholder='60000'></div>
  <div class='form-group' id='c-gearbox-last-grp' style='display:${showAuto}'><label class='form-label'>${cs?'Naposledy při (km)':'Last done (km)'}</label><input type='number' class='form-input' id='c-gearbox-oil-last' placeholder='245448'></div>
  <div class='form-group' id='c-gearbox-warn-grp' style='display:${showAuto}'><label class='form-label'>${cs?'Varovat (km zbývá)':'Warn (km left)'}</label><input type='number' class='form-input' id='c-gearbox-oil-warn' value='1000'></div>
  <div class='form-section-label' id='x4-section-label' style='display:${show4x4}'>
    ${cs?'Výměna oleje ve čtyřkolce':'4×4 oil change'}
    <span style='display:block;font-weight:400;color:var(--text3);font-size:.7rem;margin-top:1px'>${cs?'pohon 4×4':'4×4 drive'}</span>
  </div>
  <div class='form-group' id='c-4x4-int-grp' style='display:${show4x4}'><label class='form-label'>${cs?'Interval (km)':'Interval (km)'}</label><input type='number' class='form-input' id='c-4x4-oil-interval' placeholder='60000'></div>
  <div class='form-group' id='c-4x4-last-grp' style='display:${show4x4}'><label class='form-label'>${cs?'Naposledy při (km)':'Last done (km)'}</label><input type='number' class='form-input' id='c-4x4-oil-last' placeholder='245448'></div>
  <div class='form-group' id='c-4x4-warn-grp' style='display:${show4x4}'><label class='form-label'>${cs?'Varovat (km zbývá)':'Warn (km left)'}</label><input type='number' class='form-input' id='c-4x4-oil-warn' value='1000'></div>
  <div class='form-section-label'>${cs?'Chladící kapalina':'Coolant'}</div>
  <div class='form-group'><label class='form-label'>${cs?'Typ chladící kapaliny':'Coolant type'}</label><input type='text' class='form-input' id='c-coolant-type' maxlength='100' placeholder='G13 / G12+'></div>
</div>`;
}

// Vehicle notes (Markdown) — own section in edit page, appended to step 3 in wizard.
function buildNotesSectionForm(cs, withLabel){
  return `
<div class='form-grid'>
  ${withLabel?`<div class='form-section-label'>${cs?'Poznámky k vozidlu':'Vehicle notes'}</div>`:''}
  <div class='form-group full'>
    <div class='md-tabs'>
      <button type='button' class='md-tab active' data-action='noteTab' data-mode='edit'>${cs?'Upravit':'Edit'}</button>
      <button type='button' class='md-tab' data-action='noteTab' data-mode='preview'>${cs?'Náhled':'Preview'}</button>
      <span class='md-hint'><span>**${cs?'tučně':'bold'}**</span><span>*${cs?'kurzíva':'italic'}*</span><span># ${cs?'nadpis':'heading'}</span><span>- ${cs?'seznam':'list'}</span><span>[${cs?'odkaz':'link'}](https://…)</span></span>
    </div>
    <textarea class='form-textarea' id='c-note' rows='8' maxlength='4000' placeholder='${cs?'Poznámky… (podporuje Markdown)':'Notes… (Markdown supported)'}'></textarea>
    <div class='md-note md-preview' id='c-note-preview' hidden></div>
  </div>
</div>`;
}

function setNoteTab(mode){
  const ta=document.getElementById('c-note'), pv=document.getElementById('c-note-preview');
  if(!ta||!pv) return;
  const preview = mode==='preview';
  if(preview){
    const v=ta.value.trim();
    pv.style.minHeight=ta.offsetHeight+'px';
    pv.innerHTML = v ? renderMarkdown(v)
      : `<p class='md-empty'>${state.lang==='cs'?'Zatím žádná poznámka':'No notes yet'}</p>`;
  }
  ta.hidden=preview; pv.hidden=!preview;
  document.querySelectorAll('.md-tab').forEach(b=>b.classList.toggle('active', b.dataset.mode===mode));
}

function saveCar(){
  // In wizard mode only the current step is rendered — capture what's currently
  // in the DOM into the draft first so we can safely read every field from
  // either the DOM (edit / current wizard step) or the accumulated draft.
  const isWizard = !state.editingCarId;
  if(isWizard) _saveWizardDraft();
  const draft = isWizard ? _wizardDraftData : {};
  const gv = (id, draftKey) => {
    const el = document.getElementById(id);
    if(el) return el.value;
    const k = draftKey || id;
    return draft[k] !== undefined && draft[k] !== null ? String(draft[k]) : '';
  };
  const gc = (id, draftKey) => {
    const el = document.getElementById(id);
    if(el) return !!el.checked;
    return draftKey ? !!draft[draftKey] : false;
  };
  const gDate = (prefix) => {
    if(document.getElementById(prefix+'-wrap')){
      const v = getDateTriple(prefix);
      if(v) return v;
    }
    return draft[prefix] || null;
  };

  const make = gv('c-make').trim();
  const model = gv('c-model').trim();
  const fuelType = gv('c-fueltype');

  if(!make){showToast(state.lang==='cs'?'Značka je povinná':'Make is required','error');return;}
  if(!model){showToast(state.lang==='cs'?'Model je povinný':'Model is required','error');return;}
  if(!fuelType){showToast(state.lang==='cs'?'Typ paliva je povinný':'Fuel type is required','error');return;}

  const plate = gv('c-plate').trim().toUpperCase() || null;
  const vin = gv('c-vin').trim().toUpperCase() || null;

  // Uniqueness validation for plate and VIN
  if(plate && state.cars.some(c => c.plate === plate && c.id !== state.editingCarId)){
    showToast(state.lang==='cs'?'Tato SPZ je již evidována u jiného vozidla':'This license plate is already registered','error');
    return;
  }
  if(vin && state.cars.some(c => c.vin === vin && c.id !== state.editingCarId)){
    showToast(state.lang==='cs'?'Toto VIN je již evidováno u jiného vozidla':'This VIN is already registered','error');
    return;
  }
  // Status is mandatory — the placeholder value '' is not acceptable.
  const statusVal = gv('c-status', '_status');
  if(!CAR_STATUSES.includes(statusVal)){
    showToast(state.lang==='cs'?'Vyberte stav vozidla':'Please select a vehicle status','error');
    document.getElementById('c-status')?.focus();
    return;
  }

  const data={
    make,model,
    year:parseInt(gv('c-year'))||null,
    plate,
    vin,
    fuelType,
    status:statusVal,
    classification: (function(){
      const c = gv('c-classification', '_classification');
      return CAR_CLASSIFICATIONS.includes(c) ? c : 'standard';
    })(),
    salePrice:parseInt(gv('c-sale-price', '_salePrice'))||null,
    saleAdUrl:(gv('c-sale-url', '_saleAdUrl')||'').trim()||null,
    startOdo:parseInt(gv('c-startodo'))||0,
    color:(draft['_color']||state.selectedColor),
    stk:gDate('c-stk'),
    stkWarn:parseInt(gv('c-stk-warn'))||30,
    emission:gDate('c-emission'),
    emissionWarn:parseInt(gv('c-emission-warn'))||30,
    pov:gDate('c-pov'),
    povWarn:parseInt(gv('c-pov-warn'))||30,
    insurance:gDate('c-ins'),
    insuranceWarn:parseInt(gv('c-ins-warn'))||30,
    assist:gDate('c-assist'),
    assistWarn:parseInt(gv('c-assist-warn'))||30,
    vignette:gDate('c-vignette'),
    vignetteWarn:parseInt(gv('c-vignette-warn'))||30,
    oilInterval:parseInt(gv('c-oil-interval'))||null,
    oilLastKm:parseInt(gv('c-oil-last'))||null,
    oilWarn:parseInt(gv('c-oil-warn'))||1000,
    oilType:gv('c-oil-type').trim()||null,
    coolantType:gv('c-coolant-type').trim()||null,
    // Automatic gearbox and 4x4 drive
    hasAutomatic:gc('c-has-automatic', '_hasAutomatic'),
    has4x4:gc('c-has-4x4', '_has4x4'),
    gearboxOilInterval:parseInt(gv('c-gearbox-oil-interval'))||null,
    gearboxOilLastKm:parseInt(gv('c-gearbox-oil-last'))||null,
    gearboxOilWarn:parseInt(gv('c-gearbox-oil-warn'))||1000,
    xferOilInterval:parseInt(gv('c-4x4-oil-interval'))||null,
    xferOilLastKm:parseInt(gv('c-4x4-oil-last'))||null,
    xferOilWarn:parseInt(gv('c-4x4-oil-warn'))||1000,
    note:gv('c-note').trim(),
    acquired:gDate('c-acquired'),
    decommissioned:gDate('c-decommissioned'),
    // Tyres — only save when the tab was opened (elements exist)
    ...(document.getElementById('c-tyre-allseason')!==null ? {
      tyreAllSeason: document.getElementById('c-tyre-allseason').checked,
      tyres: {
        summer:   getTyreSet('summer'),
        winter:   getTyreSet('winter'),
        allseason: getTyreSet('allseason'),
      }
    } : {}),
  };
  if(state.editingCarId){
    const idx=state.cars.findIndex(c=>c.id===state.editingCarId);
    state.cars[idx]={...state.cars[idx],...data};
  }else{
    const nc={id:uid(),...data};
    state.cars.push(nc);state.currentCarId=nc.id;
  }
  saveData();
  // Clear wizard draft
  _wizardDraftData = {};
  // Navigate back
  const returnTo = state.editReturnPage || 'fleet';
  state.editingCarId = null;
  showPage(returnTo);
  showToast(state.lang==='cs'?'Vozidlo uloženo':'Vehicle saved','success');
}

function deleteCar(){
  if(!confirm(t('confirm_delete_car')))return;
  state.records=state.records.filter(r=>r.carId!==state.editingCarId);
  state.fuels=state.fuels.filter(f=>f.carId!==state.editingCarId);
  state.reminders=state.reminders.filter(r=>r.carId!==state.editingCarId);
  state.cars=state.cars.filter(c=>c.id!==state.editingCarId);
  state.currentCarId=state.cars[0]?.id||null;
  _wizardDraftData={};
  state.editingCarId=null;
  saveData();
  showPage('fleet');
  showToast(state.lang==='cs'?'Vozidlo smazáno':'Vehicle deleted','success');
}

// Move a vehicle to the archive (status → decommissioned).
// Called from a fleet card (data-id) or from the edit-page footer (no data-id → currently edited).
function archiveCar(id){
  const carId = id || state.editingCarId;
  const car = getCar(carId);
  if(!car) return;
  const cs = state.lang==='cs';
  if(!confirm(cs
    ? `Přesunout „${car.make||''} ${car.model||''}" do archivu?\nVozidlo bude označeno jako vyřazené, přestane se zobrazovat v Servisu a Připomínkách. Historie záznamů zůstane zachována.`
    : `Move "${car.make||''} ${car.model||''}" to archive?\nThe vehicle will be marked as decommissioned and hidden from Service and Reminders. All records remain intact.`)) return;
  car.status = 'decommissioned';
  if(!car.decommissioned) car.decommissioned = new Date().toISOString().slice(0,10);
  saveData();
  // If the user clicked from a fleet card, stay on fleet; from the edit footer, return to fleet.
  if(state.editingCarId === carId){
    state.editingCarId = null;
    showPage('fleet');
  } else {
    renderAll();
  }
  showToast(cs?'Vozidlo přesunuto do archivu':'Vehicle moved to archive','success');
}

// Return a vehicle from the archive back into service.
function unarchiveCar(id){
  const carId = id || state.editingCarId;
  const car = getCar(carId);
  if(!car) return;
  const cs = state.lang==='cs';
  car.status = 'operational';
  car.decommissioned = null;
  saveData();
  if(state.editingCarId === carId){
    renderAll(); // edit page re-renders with the current state
  } else {
    renderAll();
  }
  showToast(cs?'Vozidlo vráceno do provozu':'Vehicle restored to service','success');
}

// ─── REMINDERS ───────────────────────────────────────────────
function openReminderModal(){
  const carSel=document.getElementById('rem-car');
  carSel.innerHTML=state.cars.map(c=>`<option value="${esc(c.id)}" ${c.id===state.currentCarId?'selected':''}>${esc(c.make||'')} ${esc(c.model||c.name||'')}</option>`).join('');
  document.getElementById('rem-name').value='';
  document.getElementById('rem-type').value='km';
  const hEl=document.getElementById('rem-date-h');
  const mEl=document.getElementById('rem-date-min');
  if(hEl) hEl.value='';
  if(mEl) mEl.value='';
  // Notification checkbox — defaults to ON if notifications are enabled app-wide
  const notifyEl=document.getElementById('rem-notify');
  if(notifyEl){
    const enabled = !!state.settings.notificationsEnabled && _notifPermission()==='granted';
    notifyEl.checked = true;
    notifyEl.disabled = !enabled;
    const hint=document.getElementById('rem-notify-hint');
    if(hint){
      if(!enabled){
        hint.style.display='';
        hint.textContent = state.lang==='cs'
          ? 'Notifikace nejsou v aplikaci povoleny (Nastavení → Notifikace).'
          : 'Notifications are not enabled in the app (Settings → Notifications).';
      } else { hint.style.display='none'; }
    }
  }
  toggleReminderType();
  prefillReminderFromCar(state.currentCarId);
  openModal('reminder-modal');
}
function prefillReminderFromCar(carId){
  const car=getCar(carId);
  const maxOdo=getMaxOdo(carId)||0;
  // Interval km — pre-fill from the vehicle profile if available
  document.getElementById('rem-interval').value=car?.oilInterval||'';
  // Last done — pre-fill the last oil change from the profile, fallback to max odo
  document.getElementById('rem-lastdone').value=car?.oilLastKm||maxOdo||'';
  document.getElementById('rem-warn').value=car?.oilWarn||'1000';
  setDateTriple('rem-date','');
  // Hint below the field — show the current vehicle km
  const hint=document.getElementById('rem-odo-hint');
  if(hint) hint.textContent=maxOdo>0?(state.lang==='cs'?`Aktuální stav: ${fmtNum(maxOdo)} km`:`Current odometer: ${fmtNum(maxOdo)} km`):'';
}
function toggleReminderType(){
  const v=document.getElementById('rem-type').value;
  document.getElementById('rem-km-group').style.display=v==='km'?'':'none';
  document.getElementById('rem-lastdone-group').style.display=v==='km'?'':'none';
  document.getElementById('rem-warn-group').style.display=v==='km'?'':'none';
  document.getElementById('rem-date-group').style.display=v==='date'?'':'none';
}
function saveReminder(){
  const name=document.getElementById('rem-name').value.trim();
  if(!name){showToast(t('required_field'),'error');return;}
  // Time — two optional inputs HH and MM, assembled into HH:MM in 24h format.
  // If either is empty or out of range the time is not saved (null).
  const hh=parseInt(document.getElementById('rem-date-h')?.value,10);
  const mm=parseInt(document.getElementById('rem-date-min')?.value,10);
  let time=null;
  if(Number.isInteger(hh)&&hh>=0&&hh<=23&&Number.isInteger(mm)&&mm>=0&&mm<=59){
    time=String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');
  }
  state.reminders.push({id:uid(),carId:document.getElementById('rem-car').value,name,
    type:document.getElementById('rem-type').value,
    interval:parseInt(document.getElementById('rem-interval').value)||null,
    lastDone:parseInt(document.getElementById('rem-lastdone').value)||null,
    date:getDateTriple('rem-date')||null,
    time,
    warnAt:parseInt(document.getElementById('rem-warn').value)||1000,
    notify: document.getElementById('rem-notify')?.checked !== false,
    lastNotifiedAt: null});
  saveData();closeModal('reminder-modal');renderAll();
}
function deleteReminder(id){state.reminders=state.reminders.filter(r=>r.id!==id);saveData();renderRemindersPage();}

// ─── IMPORT / EXPORT ─────────────────────────────────────────
// Backup schema version. Bump when the shape changes (adding/removing top-level fields).
const BACKUP_SCHEMA_VERSION = 2;
const APP_VERSION = '3.20.1';
const APP_BUILD = '20261202-001';

function exportData(){
  const now=new Date();
  const pad=n=>String(n).padStart(2,'0');
  const ts=`${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  // Note: we persist ALL data from state — unified with saveData()
  // (cars/records/fuels/reminders/jobs + settings + lang). Car statuses (sold,
  // decommissioned, for_sale, storage, in_restoration) and classification are
  // part of the car objects and serialize automatically.
  const payload={
    app:'MyCars',
    version:APP_VERSION,
    schema:BACKUP_SCHEMA_VERSION,
    exportedAt:now.toISOString(),
    lang:state.lang,
    settings:state.settings,
    cars:state.cars,
    records:state.records,
    fuels:state.fuels,
    reminders:state.reminders,
    jobs:state.jobs,
  };
  const data=JSON.stringify(payload,null,2);
  const blob=new Blob([data],{type:'application/json'});
  const url=URL.createObjectURL(blob);const a=document.createElement('a');
  a.href=url;a.download=`mycars_${ts}.json`;a.click();URL.revokeObjectURL(url);
  showToast(t('export_ok'),'success');
}
function importData(e){
  const file=e.target.files[0];if(!file)return;
  if(file.size>20*1024*1024){showToast('Import failed','error');e.target.value='';return;}
  const cs=state.lang==='cs';
  const reader=new FileReader();
  reader.onload=ev=>{
    try{
      const raw=safeJsonParse(ev.target.result);
      // Legacy backups have no schema or jobs, but still contain the core collections.
      const requiredCollections=['cars','records','fuels'];
      const optionalCollections=['reminders','jobs'];
      const isCollection=value=>Array.isArray(value)&&value.length<=MAX_ARR_LEN&&
        value.every(entry=>entry&&typeof entry==='object'&&!Array.isArray(entry));
      if(!raw||!requiredCollections.every(key=>isCollection(raw[key]))||
         !optionalCollections.every(key=>!Object.hasOwn(raw,key)||isCollection(raw[key]))){
        throw new Error('Invalid MyCars backup structure');
      }
      // Forward-compat check — if the backup was produced by a newer version
      // (higher schema), warn the user that their installation is out of date
      // and some data may not load correctly (e.g. a new car status falls back
      // to the default). The user may proceed or cancel.
      const fileSchema = (raw && typeof raw.schema==='number') ? raw.schema : 1;
      const fileVersion = (raw && typeof raw.version==='string') ? raw.version : null;
      if(fileSchema > BACKUP_SCHEMA_VERSION){
        const msg = cs
          ? `Záloha pochází z novější verze MyCars${fileVersion?` (${fileVersion})`:''}.\n\nSchéma zálohy: ${fileSchema}\nSchéma této aplikace: ${BACKUP_SCHEMA_VERSION} (verze ${APP_VERSION})\n\nNěkterá data (např. nové stavy nebo pole vozidel) se nemusí načíst správně.\nDoporučujeme nejprve aktualizovat aplikaci.\n\nPokračovat v importu i tak?`
          : `This backup comes from a newer MyCars version${fileVersion?` (${fileVersion})`:''}.\n\nBackup schema: ${fileSchema}\nThis app schema: ${BACKUP_SCHEMA_VERSION} (version ${APP_VERSION})\n\nSome data (e.g. new vehicle statuses or fields) may not load correctly.\nWe recommend updating the app first.\n\nProceed with import anyway?`;
        if(!confirm(msg)){
          showToast(cs?'Import zrušen':'Import cancelled','');
          e.target.value='';
          return;
        }
      }
      const d=sanitizeImported(raw);
      state.cars=d.cars;state.records=d.records;
      state.fuels=d.fuels;state.reminders=d.reminders;
      state.jobs=d.jobs||[];
      // Settings/lang from the backup (sanitizeImported already validates them).
      if(d.settings) Object.assign(state.settings, d.settings);
      if(d.lang) state.lang=d.lang;
      if(state.cars.length)state.currentCarId=state.cars[0].id;
      state.filterCat='';state.search='';state.fuelSearch='';
      saveData();
      applyTheme(); // in case the theme changed via the backup
      renderAll();
      // Summary — user sees the counts immediately (including archived cars).
      const archived=state.cars.filter(isCarArchived).length;
      const summary=cs
        ? `Importováno: ${state.cars.length} vozidel${archived?` (${archived} v archivu)`:''}, ${state.records.length} záznamů, ${state.fuels.length} tankování, ${state.reminders.length} připomínek, ${state.jobs.length} zakázek`
        : `Imported: ${state.cars.length} vehicles${archived?` (${archived} archived)`:''}, ${state.records.length} records, ${state.fuels.length} fuel logs, ${state.reminders.length} reminders, ${state.jobs.length} jobs`;
      showToast(summary,'success');
    }catch(err){
      console.warn('Import failed',err);
      showToast(cs?'Import selhal — neplatný soubor':'Import failed — invalid file','error');
    }
  };
  reader.readAsText(file);e.target.value='';
}

// ─── TOAST ───────────────────────────────────────────────────
let toastTimer;
function showToast(msg,type=''){
  const el=document.getElementById('toast');el.textContent=msg;el.className='show '+type;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.className='';},2500);
}

// ── Modal overlay — clicking outside the window does NOT close the form ─────────
// Forms are only closed via the ✕ button or Cancel, to avoid losing typed data.

// ─── DIARY PAGE ──────────────────────────────────────────────
// Chronological feed of every event across vehicles. Merges records +
// fuels + jobs + lifecycle (acquired/decommissioned), sorts desc by date
// and groups by month.

// Returns an event array for the given car IDs. Every event has:
//   { date: 'YYYY-MM-DD', type: 'record'|'fuel'|'job'|'lifecycle',
//     subtype, carId, title, desc, cost, odo, color, sortKey }
function buildDiaryEvents(carIds){
  const set = new Set(carIds);
  const evs = [];
  const cs = state.lang==='cs';
  const cats = Array.isArray(state.diaryCats) ? state.diaryCats : [];
  const catSet = new Set(cats);
  const anyCat = catSet.size > 0;

  // Records — always included, but filtered by the selected categories
  for(const r of state.records){
    if(!set.has(r.carId)) continue;
    if(anyCat && !catSet.has(r.cat)) continue;
    evs.push({
      date:r.date, type:'record', subtype:r.cat||'', carId:r.carId,
      title:r.desc||t('diary_event_record'),
      cat:r.cat||'', odo:r.odo||null, cost:r.price||0,
      note:r.note||'',
      color:CAT_COLORS[r.cat]||'#888',
      sortKey:(r.date||'')+'-r-'+r.id,
    });
  }

  // Fuel, jobs and lifecycle have no category. If the user picked specific
  // categories (targeting records), hide them. Without a chosen category we
  // show every event.
  if(!anyCat){
    for(const f of state.fuels){
      if(!set.has(f.carId)) continue;
      const liters = (f.liters||0).toFixed(2).replace('.',',');
      const subtitle = `${liters} l${f.fullTank?' · '+(cs?'plná':'full'):''} · ${fuelTypeLabel(f.fuelTypeId)}`;
      evs.push({
        date:f.date, type:'fuel', subtype:'fuel', carId:f.carId,
        title:t('diary_event_fuel'),
        subtitle, odo:f.odo||null, cost:f.cost||0,
        note:f.note||'',
        color:'#3b82f6',
        sortKey:(f.date||'')+'-f-'+f.id,
      });
    }

    for(const j of state.jobs){
      if(!set.has(j.carId)) continue;
      if(j.startDate){
        evs.push({
          date:j.startDate, type:'job', subtype:'created', carId:j.carId,
          title:t('diary_event_job_created'),
          subtitle:j.shop||'', cost:j.estimatedCost||0, odo:null,
          note:j.notes||'',
          color:'#a855f7',
          sortKey:j.startDate+'-jc-'+j.id,
        });
      }
      if(j.status==='done'){
        const d = j.endDate || j.startDate;
        if(d){
          evs.push({
            date:d, type:'job', subtype:'done', carId:j.carId,
            title:t('diary_event_job_done'),
            subtitle:j.shop||'', cost:j.estimatedCost||0, odo:null,
            note:j.notes||'',
            color:'#10b981',
            sortKey:d+'-jd-'+j.id,
          });
        }
      }
      if(j.status==='cancelled'){
        const d = j.endDate || j.startDate;
        if(d){
          evs.push({
            date:d, type:'job', subtype:'cancelled', carId:j.carId,
            title:t('diary_event_job_cancelled'),
            subtitle:j.shop||'', cost:0, odo:null,
            note:j.notes||'',
            color:'#6b7280',
            sortKey:d+'-jx-'+j.id,
          });
        }
      }
    }

    for(const c of state.cars){
      if(!set.has(c.id)) continue;
      if(c.acquired){
        evs.push({
          date:c.acquired, type:'lifecycle', subtype:'acquired', carId:c.id,
          title:t('diary_event_acquired'),
          cost:0, odo:c.startOdo||null,
          color:'#22c55e',
          sortKey:c.acquired+'-la-'+c.id,
        });
      }
      if(c.decommissioned){
        const isSold = c.status==='sold';
        evs.push({
          date:c.decommissioned, type:'lifecycle',
          subtype:isSold?'sold':'decommissioned', carId:c.id,
          title:t(isSold?'diary_event_sold':'diary_event_decommissioned'),
          cost:isSold?(c.salePrice||0):0, odo:null,
          color:isSold?'#f59e0b':'#ef4444',
          sortKey:c.decommissioned+'-ld-'+c.id,
        });
      }
    }
  }

  // Full-text search (title, subtitle, cat, note, vehicle plate)
  const q = (state.diarySearch||'').trim().toLowerCase();
  let filtered = evs;
  if(q){
    filtered = evs.filter(e=>{
      const car = getCar(e.carId);
      const carStr = car ? `${car.make||''} ${car.model||''} ${car.plate||''}`.toLowerCase() : '';
      return (e.title||'').toLowerCase().includes(q)
        || (e.subtitle||'').toLowerCase().includes(q)
        || (e.cat||'').toLowerCase().includes(q)
        || (e.note||'').toLowerCase().includes(q)
        || carStr.includes(q);
    });
  }

  // Sort desc (sortKey contains date-type-id so events from the same day
  // have a deterministic order)
  filtered.sort((a,b)=>b.sortKey.localeCompare(a.sortKey));
  return filtered;
}

// Format the monthly header ("Červen 2026" / "June 2026")
function diaryMonthLabel(yyyyMM){
  const [y,m] = yyyyMM.split('-');
  const dt = new Date(Number(y), Number(m)-1, 1);
  const cs = state.lang==='cs';
  const month = dt.toLocaleDateString(cs?'cs-CZ':'en-US', { month:'long' });
  return month.charAt(0).toUpperCase()+month.slice(1)+' '+y;
}

function renderDiaryPage(){
  const el = document.getElementById('content');
  const cs = state.lang==='cs';

  // Resolve scope (which cars)
  const v = state.diaryCarId;
  let carIds;
  if(!v) carIds = state.cars.filter(c=>!isCarArchived(c)).map(c=>c.id);
  else if(v==='__all__') carIds = state.cars.map(c=>c.id);
  else if(getCar(v)) carIds = [v];
  else { state.diaryCarId = null; carIds = state.cars.filter(c=>!isCarArchived(c)).map(c=>c.id); }

  const events = buildDiaryEvents(carIds);

  // Clickable category chips (multi-select). Empty selection = all.
  const activeCats = new Set(Array.isArray(state.diaryCats)?state.diaryCats:[]);
  // Count which categories actually have records in the current scope —
  // empty chips would waste space, especially on mobile.
  // We intentionally scan state.records (not events) so filtered-out categories still show.
  const carIdSet = new Set(carIds);
  const catCounts = Object.create(null);
  for(const r of state.records){
    if(!carIdSet.has(r.carId)) continue;
    if(r.cat) catCounts[r.cat] = (catCounts[r.cat]||0)+1;
  }
  const catChips = CATEGORIES[state.lang].map(c=>{
    const key = normalizeCat(c);
    const on = activeCats.has(key);
    // Hide categories with no records — unless the category is currently
    // selected (user must be able to click it off).
    if(!on && !catCounts[key]) return '';
    const color = CAT_COLORS[key] || 'var(--accent)';
    const style = on
      ? `background:${color}22;color:${color};border-color:${color}66`
      : '';
    return `<button class="diary-chip ${on?'on':''}" data-action="toggleDiaryCat" data-cat="${esc(key)}" style="${style}">
      ${esc(c)}
    </button>`;
  }).join('');
  const clearBtn = activeCats.size
    ? `<button class="diary-chip diary-chip-clear" data-action="clearDiaryCats" title="${esc(cs?'Zrušit všechny filtry kategorií':'Clear category filters')}">✕</button>`
    : '';

  const head = `
    <div class="diary-toolbar">
      <div class="diary-search-wrap">
        <input type="search" class="form-input diary-search" id="diary-search"
          placeholder="${cs?'Hledat v deníku…':'Search diary…'}"
          value="${esc(state.diarySearch||'')}"
          data-oninput="setDiarySearch">
      </div>
      <div class="diary-chips" role="group" aria-label="${esc(cs?'Filtr kategorií':'Category filter')}">
        ${catChips}${clearBtn}
      </div>
      <div class="diary-count">${events.length} ${esc(t('diary_count'))}</div>
    </div>`;

  if(!events.length){
    el.innerHTML = head + `
      <div class="empty" style="padding:48px 16px;">
        <div class="empty-icon">— —</div>
        <p><strong>${esc(t('diary_no_events'))}</strong></p>
        <p style="color:var(--text2);font-size:.86rem">${esc(t('diary_no_events_hint'))}</p>
      </div>`;
    return;
  }

  // Group by YYYY-MM
  const groups = new Map();
  for(const e of events){
    const key = (e.date||'').slice(0,7) || '0000-00';
    if(!groups.has(key)) groups.set(key, []);
    groups.get(key).push(e);
  }

  let html = head + '<div class="diary-feed">';
  for(const [yyyyMM, list] of groups){
    html += `<div class="diary-month-head"><span class="diary-month-label">${esc(diaryMonthLabel(yyyyMM))}</span><span class="diary-month-count">${list.length}</span></div>`;
    html += '<div class="diary-month-items">';
    for(const e of list){
      const car = getCar(e.carId);
      const carName = car ? `${car.make||''} ${car.model||''}`.trim() : '';
      const plate = car?.plate || '';
      const dot = car?.color || '#888';
      const dateStr = fmtDate(e.date);
      const costStr = e.cost ? fmtMoney(e.cost) : '';
      const odoStr = e.odo ? `${(e.odo).toLocaleString('cs-CZ')} km` : '';
      // Subtitle assembly
      let sub = '';
      if(e.type==='record' && e.cat){
        sub = `<span class="diary-cat-badge" style="background:${e.color}22;color:${e.color}">${esc(getCatDisplay(e.cat))}</span>`;
      } else if(e.subtitle){
        sub = `<span class="diary-sub">${esc(e.subtitle)}</span>`;
      }
      html += `
        <div class="diary-item" style="--ev-color:${e.color}">
          <div class="diary-item-bullet"></div>
          <div class="diary-item-body">
            <div class="diary-item-head">
              <span class="diary-date">${esc(dateStr)}</span>
              <span class="diary-car">${carDotHtml(dot,'diary-car-dot')}<span class="diary-car-name">${esc(carName)}</span>${plate?`<span class="diary-car-plate">${esc(plate)}</span>`:''}</span>
            </div>
            <div class="diary-item-title">${esc(e.title)}</div>
            <div class="diary-item-meta">
              ${sub}
              ${odoStr?`<span class="diary-odo">${esc(odoStr)}</span>`:''}
              ${costStr?`<span class="diary-cost">${esc(costStr)}</span>`:''}
            </div>
            ${e.note?`<div class="diary-item-note">${esc(e.note)}</div>`:''}
          </div>
        </div>`;
    }
    html += '</div>';
  }
  html += '</div>';
  el.innerHTML = html;
}

function setDiarySearch(val){
  state.diarySearch = val||'';
  // Only re-render content (would keeping input focus need debouncing? — render is fast but focus is lost)
  // Lightweight UX: filter on each keystroke; for simplicity we re-render and then restore focus.
  renderDiaryPage();
  const inp = document.getElementById('diary-search');
  if(inp){ inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
}

function toggleDiaryCat(cat){
  if(!cat) return;
  if(!Array.isArray(state.diaryCats)) state.diaryCats = [];
  const i = state.diaryCats.indexOf(cat);
  if(i>=0) state.diaryCats.splice(i,1);
  else state.diaryCats.push(cat);
  renderDiaryPage();
}

function clearDiaryCats(){
  state.diaryCats = [];
  renderDiaryPage();
}

// ─── SETTINGS PAGE ───────────────────────────────────────────
function renderSettings(){
  const el=document.getElementById('content');
  const cs=state.lang==='cs';
  const totalRecords=state.records.length;
  const totalFuels=state.fuels.length;
  const activeCars=state.cars.filter(c=>!isCarArchived(c)).length;
  const inactiveCars=state.cars.length-activeCars;

  el.innerHTML=`

    <!-- ── Two-column layout: left = preferences, right = system/info ── -->
    <div class="settings-two-col">

      <!-- LEFT column: Vzhled · Jazyk · Připomínky -->
      <div>
        <div class="section-title">${cs?'Vzhled':'Appearance'}</div>
        <div class="settings-card settings-col-card">
          <div class="settings-card-title" style="margin-bottom:6px;">${cs?'Barevné téma':'Color theme'}</div>
          <div class="settings-card-desc" style="margin-bottom:14px;">${cs
            ?'Tmavé téma je výchozí. Světlé je optimalizované pro přímé slunce. Sklo používá průhledné prvky s gradientovým pozadím.'
            :'Dark theme is the default. Light is optimized for direct sunlight. Glass uses translucent surfaces over a gradient background.'}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button data-action="setTheme" data-theme="dark" class="btn ${(state.settings.theme||'dark')==='dark'?'btn-primary':'btn-ghost'}" style="flex:1;justify-content:center;min-width:100px;">
              ${cs?'Tmavé':'Dark'}
            </button>
            <button data-action="setTheme" data-theme="bright" class="btn ${state.settings.theme==='bright'?'btn-primary':'btn-ghost'}" style="flex:1;justify-content:center;min-width:100px;">
              ${cs?'Světlé':'Light'}
            </button>
            <button data-action="setTheme" data-theme="glass" class="btn ${state.settings.theme==='glass'?'btn-primary':'btn-ghost'}" style="flex:1;justify-content:center;min-width:100px;">
              ${cs?'Sklo':'Glass'}
            </button>
          </div>
        </div>

        <div class="section-title">${cs?'Jazyk rozhraní':'Interface language'}</div>
        <div class="settings-card settings-col-card" style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
          <div style="flex:1;">
            <div class="settings-card-title" style="margin-bottom:2px;">${cs?'Přepnout jazyk':'Switch language'}</div>
            <div style="font-size:.8rem;color:var(--text2);">${cs?'Čeština / English':'Czech / English'}</div>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="lang-btn ${cs?'active':''}" data-action="setLang" data-lang="cs" title="Přepnout do češtiny">CS</button>
            <button class="lang-btn ${!cs?'active':''}" data-action="setLang" data-lang="en" title="Switch to English">EN</button>
          </div>
        </div>

        <div class="section-title">${cs?'Připomínky':'Reminders'}</div>
        <div class="settings-card settings-col-card">
          <div class="settings-card-title" style="margin-bottom:6px;">${cs?'Přezutí pneumatik':'Tyre change reminders'}</div>
          <div class="settings-card-desc" style="margin-bottom:12px;">${cs
            ?'Automaticky upozorní 30 dní před 1.\u00a011. (zimní) a před 31.\u00a03. (letní) pro každé aktivní vozidlo.'
            :'Automatically alerts 30 days before 1 Nov (winter) and 31 Mar (summer) for each active vehicle.'}</div>
          <div class="toggle-wrap">
            <label class="toggle">
              <input type="checkbox" id="setting-tire-reminders" ${state.settings.tireReminders?'checked':''}
                data-onchange="setTireReminders">
              <span class="toggle-slider"></span>
            </label>
            <span class="toggle-label" style="color:${state.settings.tireReminders?'var(--green)':'var(--text2)'}">
              ${state.settings.tireReminders?(cs?'Zapnuto':'Enabled'):(cs?'Vypnuto':'Disabled')}
            </span>
          </div>
        </div>

        <div class="section-title">${t('notifications')}</div>
        ${renderNotificationsSettingsCard(cs)}
      </div>

      <!-- RIGHT column: Instalace · Statistika · O aplikaci -->
      <div>
        <div class="section-title">${cs?'Instalace aplikace':'App installation'}</div>
        <div class="settings-card settings-col-card" id="pwa-install-card">
          <div class="settings-card-title">${cs?'Nainstalovat jako aplikaci':'Install as app'}</div>
          <div class="settings-card-desc">${cs
            ?'Nainstalujte MyCars jako PWA aplikaci. Po instalaci bude dostupná jako nativní aplikace na vašem zařízení — bez prohlížeče, s ikonou na ploše a plnou offline podporou.'
            :'Install MyCars as a PWA. After installation it will be available as a native-like app on your device — no browser chrome, home screen icon, full offline support.'}</div>
          ${location.protocol === 'file:'
            ? `<div style="padding:10px 14px;background:var(--surface2);border:1px solid var(--border);border-radius:var(--radius-sm);font-size:.82rem;color:var(--text2);line-height:1.6;">
                ${cs
                  ?'<strong style="color:var(--text)">Spuštěno přes file://</strong><br>Pro PWA instalaci otevřete aplikaci přes HTTP server nebo sdílenou složku přes LAN. Přes file:// funguje vše ostatní normálně.'
                  :'<strong style="color:var(--text)">Running via file://</strong><br>To install as a PWA, open the app via an HTTP server or LAN share. Everything else works normally over file://.'}
               </div>`
            : `<button id="pwa-install-btn" class="btn btn-primary" data-action="triggerPwaInstall" style="width:100%;justify-content:center;margin-top:4px;display:none">
                ↓ ${cs?'Nainstalovat MyCars':'Install MyCars'}
               </button>
               <div id="pwa-install-hint" style="margin-top:8px;font-size:.78rem;color:var(--text3)">
                 ${cs
                   ?'Tlačítko se zobrazí, jakmile prohlížeč potvrdí, že jsou splněna kritéria pro instalaci PWA.'
                   :'The button appears once the browser confirms PWA install criteria are met.'}
               </div>`
          }
        </div>

        <div class="section-title">${cs?'Statistika využití':'Usage statistics'}</div>
        <div class="settings-card settings-col-card">
          <div class="settings-info-row"><span>${cs?'Aktivních vozidel':'Active vehicles'}</span><span>${activeCars}</span></div>
          <div class="settings-info-row"><span>${cs?'Neaktivních vozidel':'Inactive vehicles'}</span><span>${inactiveCars}</span></div>
          <div class="settings-info-row"><span>${cs?'Servisních záznamů':'Service records'}</span><span>${totalRecords}</span></div>
          <div class="settings-info-row"><span>${cs?'Záznamů tankování':'Fuel entries'}</span><span>${totalFuels}</span></div>
        </div>

        <div class="section-title">${cs?'O aplikaci':'About'}</div>
        <div class="settings-card settings-col-card">
          <div class="settings-info-row"><span>${cs?'Aplikace':'Application'}</span><span>MyCars</span></div>
          <div class="settings-info-row"><span>${cs?'Verze':'Version'}</span><span>${APP_VERSION}</span></div>
          <div class="settings-info-row"><span>Build</span><span style="font-family:var(--font-mono)">${APP_BUILD}</span></div>
          <div class="settings-info-row"><span>${cs?'Autor':'Author'}</span><span>kraah</span></div>
          <div class="settings-info-row"><span>${cs?'Úložiště':'Storage'}</span><span>localStorage · mycars_v3</span></div>
          ${(()=>{
            let saved='—';
            try{
              const raw=localStorage.getItem('mycars_v3');
              if(raw){
                const p=JSON.parse(raw);
                const iso=p&&p.dataUpdatedAt;
                if(iso){
                  const dt=new Date(iso);
                  if(!isNaN(dt)) saved=dt.toLocaleString(cs?'cs-CZ':'en-US');
                }
              }
            }catch{}
            return `<div class="settings-info-row"><span>${cs?'Poslední změna záznamů':'Last record change'}</span><span style="font-family:var(--font-mono);font-size:.85rem">${saved}</span></div>`;
          })()}
          ${(()=>{
            const u=getStorageUsageSync();
            const kb=(u.used/1024).toFixed(1);
            const limitKb=(u.limit/1024/1024).toFixed(0);
            const color=u.pct>90?'var(--red)':u.pct>70?'var(--accent)':'var(--green)';
            return `<div class="settings-info-row"><span>${cs?'Využití úložiště':'Storage usage'}</span><span style="display:flex;align-items:center;gap:8px;justify-content:flex-end;flex-wrap:wrap;flex:1;min-width:0">
              <div style="flex:1;min-width:60px;max-width:120px;height:6px;background:var(--border);border-radius:3px;overflow:hidden"><div style="height:100%;width:${u.pct.toFixed(1)}%;background:${color};transition:width .3s"></div></div>
              <span style="font-family:var(--font-mono);font-size:.75rem;white-space:nowrap">${kb} KB / ~${limitKb} MB</span>
            </span></div>`;
          })()}
          ${(()=>{
            let sizeStr='—';
            try{
              const payload={
                app:'MyCars', version:APP_VERSION, schema:BACKUP_SCHEMA_VERSION,
                exportedAt:new Date().toISOString(),
                lang:state.lang, settings:state.settings,
                cars:state.cars, records:state.records, fuels:state.fuels,
                reminders:state.reminders, jobs:state.jobs,
              };
              const bytes=new Blob([JSON.stringify(payload,null,2)]).size;
              sizeStr = bytes>=1048576
                ? (bytes/1048576).toFixed(2)+' MB'
                : (bytes/1024).toFixed(1)+' KB';
            }catch{}
            return `<div class="settings-info-row"><span>${cs?'Velikost zálohy':'Backup size'}</span><span style="font-family:var(--font-mono);font-size:.85rem">${sizeStr}</span></div>`;
          })()}
          <div class="settings-info-row"><span>${cs?'Dokumentace':'Documentation'}</span><span><a href="README.md" target="_blank" rel="noopener noreferrer" style="color:var(--accent);text-decoration:none;">README.md ↗</a></span></div>
          <div class="settings-info-row"><span>${cs?'Licence':'Licence'}</span><span><a href="https://www.gnu.org/licenses/gpl-3.0-standalone.html" target="_blank" rel="noopener noreferrer" style="color:var(--accent);text-decoration:none;">GNU GPL v3 ↗</a></span></div>
        </div>
      </div>

    </div><!-- /settings-two-col -->`;
}

// ─── DATA MANAGEMENT PAGE ────────────────────────────────────
function renderDataManagement(){
  const el=document.getElementById('content');
  const cs=state.lang==='cs';
  const syncSupported = _sync.isSupported();
  const syncActive = _sync.enabled;
  const syncFolder = _sync.folderName;

  el.innerHTML=`
    ${syncSupported ? `
    <div class="section-title">${cs?'Synchronizace':'Sync'}</div>
    <div class="settings-grid" style="margin-bottom:28px;">
      <div class="settings-card"${syncActive?' style="border-color:var(--green);"':''}>
        <div class="settings-card-title" ${syncActive?'style="color:var(--green)"':''}>${cs?'Automatická záloha do složky':'Auto-backup to folder'}</div>
        <div class="settings-card-desc">${cs
          ?'Při každé změně dat se automaticky uloží záloha do zvolené složky. Pokud složku synchronizujete přes Nextcloud, Dropbox nebo Google Drive, budou data dostupná na všech vašich počítačích.'
          :'Every data change is automatically saved to the chosen folder. If you sync it via Nextcloud, Dropbox, or Google Drive, your data will be available on all your computers.'}</div>
        ${syncActive
          ? `<div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;padding:8px 12px;background:var(--surface2);border-radius:var(--radius-sm);font-size:.82rem;">
              <span style="color:var(--green);">●</span>
              <span style="color:var(--text2)">${cs?'Aktivní':'Active'} — <strong style="color:var(--text)">${esc(syncFolder||'')}</strong></span>
            </div>
            <div style="display:flex;gap:8px;">
              <button class="btn btn-ghost" data-action="syncWriteNow" style="flex:1;justify-content:center;">${cs?'Uložit nyní':'Save now'}</button>
              <button class="btn btn-ghost" data-action="syncDisconnect" style="flex:1;justify-content:center;border-color:var(--red);color:var(--red);">${cs?'Odpojit':'Disconnect'}</button>
            </div>`
          : `<button class="btn btn-primary" data-action="syncPickFolder" style="width:100%;justify-content:center;margin-top:4px;">${cs?'Vybrat složku…':'Choose folder…'}</button>`
        }
      </div>
      <div class="settings-card">
        <div class="settings-card-title">${cs?'Jak to funguje':'How it works'}</div>
        <div class="settings-card-desc" style="margin-bottom:0;line-height:1.8;">
          ${cs
            ?`<strong>1.</strong> Vyberte složku ve vašem Nextcloud/Dropbox/Google Drive.<br>
              <strong>2.</strong> Při každé změně se do ní automaticky uloží <code style="color:var(--accent)">mycars_sync.json</code>.<br>
              <strong>3.</strong> Na jiném PC otevřete MyCars — aplikace detekuje novější soubor a nabídne načtení.<br>
              <strong>4.</strong> Funguje pouze v Chrome/Edge (File System Access API).`
            :`<strong>1.</strong> Pick a folder in your Nextcloud/Dropbox/Google Drive.<br>
              <strong>2.</strong> Every change auto-saves <code style="color:var(--accent)">mycars_sync.json</code> there.<br>
              <strong>3.</strong> On another PC, open MyCars — it detects the newer file and offers to load it.<br>
              <strong>4.</strong> Works only in Chrome/Edge (File System Access API).`}
        </div>
      </div>
    </div>` : ''}

    <div class="section-title">${cs?'Import a export dat':'Data import & export'}</div>
    <div class="settings-grid" style="margin-bottom:28px;">
      <div class="settings-card">
        <div class="settings-card-title">${cs?'Export dat (JSON)':'Export data (JSON)'}</div>
        <div class="settings-card-desc">${cs?'Stáhne kompletní zálohu všech vozidel, záznamů, tankování a připomínek jako JSON soubor.':'Downloads a complete backup of all vehicles, records, fuel entries and reminders as a JSON file.'}</div>
        <button class="btn btn-ghost" data-action="exportData" style="width:100%;justify-content:center;margin-top:4px;">↑ ${cs?'Exportovat zálohu':'Export backup'}</button>
      </div>
      <div class="settings-card">
        <div class="settings-card-title">${cs?'Import dat (JSON)':'Import data (JSON)'}</div>
        <div class="settings-card-desc">${cs?'Načte zálohu z JSON souboru. Stávající data budou nahrazena.':'Loads a backup from a JSON file. Existing data will be replaced.'}</div>
        <button class="btn btn-ghost" data-action="triggerImportFile" style="width:100%;justify-content:center;margin-top:4px;">↓ ${cs?'Importovat zálohu':'Import backup'}</button>
      </div>
      <div class="settings-card">
        <div class="settings-card-title">${cs?'Import z CSV':'Import from CSV'}</div>
        <div class="settings-card-desc">${cs?'Importuje servisní záznamy nebo tankování z CSV souboru. Podporuje formát exportu z Google Sheets.':'Imports service records or fuel entries from a CSV file. Supports Google Sheets export format.'}</div>
        <button class="btn btn-fuel" data-action="openCsvImportModal" style="width:100%;justify-content:center;margin-top:4px;">CSV ${cs?'import':'import'}</button>
      </div>
    </div>

    <div class="section-title" style="color:var(--amber)">${cs?'Nebezpečná zóna':'Danger zone'}</div>
    <div class="settings-grid" style="margin-bottom:28px;">
      <div class="settings-card" style="border-color:var(--amber);">
        <div class="settings-card-title" style="color:var(--amber)">${cs?'Smazat provozní data':'Delete operational data'}</div>
        <div class="settings-card-desc">${cs?'Smaže záznamy servisu a tankování. Vozidla a jejich nastavení zůstanou zachována.':'Deletes service records and fuel entries. Vehicles and their settings will be kept.'}</div>
        <button class="btn btn-ghost" style="width:100%;justify-content:center;margin-top:4px;border-color:var(--amber);color:var(--amber);" data-action="confirmDeleteOperational">${cs?'Smazat záznamy a tankování':'Delete records & fuel'}</button>
      </div>
      <div class="settings-card" style="border-color:var(--red);">
        <div class="settings-card-title" style="color:var(--red)">${cs?'Smazat veškerá data':'Delete all data'}</div>
        <div class="settings-card-desc">${cs?'Nevratně smaže všechna vozidla, záznamy, tankování a připomínky. Tuto akci nelze vzít zpět.':'Permanently deletes all vehicles, records, fuel entries and reminders. This cannot be undone.'}</div>
        <button class="btn btn-danger" data-action="confirmDeleteAll" style="width:100%;justify-content:center;margin-top:4px;">${cs?'Smazat vše':'Delete all'}</button>
      </div>
    </div>`;
}

// ─── AUTOCOMPLETE ────────────────────────────────────────────
let acIndex = { make: -1, model: -1 };

function acGetItems(field) {
  if (field === 'make') return CAR_BRANDS;
  const make = document.getElementById('c-make')?.value.trim();
  return CAR_MODELS[make] || [];
}

function acFilter(field) {
  const input = document.getElementById('c-' + field);
  const list  = document.getElementById('ac-' + field + '-list');
  if (!input || !list) return;
  const q = input.value.trim().toLowerCase();
  const items = acGetItems(field);
  const matches = q
    ? items.filter(i => i.toLowerCase().includes(q)).slice(0, 30)
    : items.slice(0, 30);
  acIndex[field] = -1;
  if (!matches.length) { list.style.display = 'none'; return; }
  list.innerHTML = matches.map((m, i) => {
    const hi = q ? m.replace(new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&') + ')', 'gi'), '<strong>$1</strong>') : m;
    return `<div class="ac-item" data-val="${esc(m)}">` + hi + '</div>';
  }).join('');
  list.style.display = 'block';
  // Attach mousedown handlers (not click — mousedown fires before the input's
  // blur, so the picked value is applied before the dropdown auto-hides).
  // Inline `onmousedown="…"` would violate CSP `script-src 'self'`.
  list.querySelectorAll('.ac-item').forEach(el => {
    el.addEventListener('mousedown', ev => {
      ev.preventDefault();
      acPick(field, el.dataset.val);
    });
  });
}

function acPick(field, value) {
  const input = document.getElementById('c-' + field);
  const list  = document.getElementById('ac-' + field + '-list');
  input.value = value;
  list.style.display = 'none';
  acIndex[field] = -1;
  // When brand changes, reset and re-filter model
  if (field === 'make') {
    const modelInput = document.getElementById('c-model');
    if (modelInput) modelInput.value = '';
    acFilter('model');
  }
  input.dispatchEvent(new Event('change'));
}

function acKey(event, field) {
  const list = document.getElementById('ac-' + field + '-list');
  if (!list || list.style.display === 'none') return;
  const items = list.querySelectorAll('.ac-item');
  if (!items.length) return;
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    acIndex[field] = Math.min(acIndex[field] + 1, items.length - 1);
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    acIndex[field] = Math.max(acIndex[field] - 1, 0);
  } else if (event.key === 'Enter' && acIndex[field] >= 0) {
    event.preventDefault();
    acPick(field, items[acIndex[field]].dataset.val);
    return;
  } else if (event.key === 'Escape') {
    list.style.display = 'none'; return;
  }
  items.forEach((el, i) => el.classList.toggle('ac-selected', i === acIndex[field]));
  if (acIndex[field] >= 0) items[acIndex[field]].scrollIntoView({ block: 'nearest' });
}

// Close dropdowns on Escape key
document.addEventListener('keydown', e => {
  if(e.key === 'Escape') closeCswMenu();
});

// Close dropdowns when clicking outside
document.addEventListener('click', e => {
  ['make','model'].forEach(f => {
    const wrap = document.getElementById('ac-' + f + '-wrap');
    if (wrap && !wrap.contains(e.target)) {
      const list = document.getElementById('ac-' + f + '-list');
      if (list) list.style.display = 'none';
    }
  });
  // Close car switcher dropdown
  const dd=document.getElementById('csw-dropdown');
  if(dd&&!dd.contains(e.target)){
    const menu=document.getElementById('csw-menu');
    const trigger=document.getElementById('csw-trigger');
    if(menu&&menu.style.display!=='none'){menu.style.display='none';trigger?.classList.remove('open');trigger?.setAttribute('aria-expanded','false');}
  }
});

// ─── FILE SYNC (File System Access API) ──────────────────────
// Provides auto-backup to a user-chosen synced folder (Nextcloud/Dropbox/etc.)
// On startup, checks if the synced file is newer → offers to load it.
// On every saveData(), writes the current state to the synced file.
const _sync = (function(){
  const DB_NAME = 'mycars_sync';
  const STORE = 'handles';
  const KEY = 'syncDir';
  const FILENAME = 'mycars_sync.json';
  let _dirHandle = null;
  let _enabled = false;
  let _lastWriteTs = null; // avoid write storms
  let _suppressNextCheck = false; // after a local save, don't immediately re-prompt

  // ── IndexedDB helpers (for persisting directory handle) ──
  function _openDB(){
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => { req.result.createObjectStore(STORE); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function _saveHandle(handle){
    const db = await _openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(handle, KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
  async function _loadHandle(){
    const db = await _openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }
  async function _clearHandle(){
    const db = await _openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // ── Check if File System Access API is available ──
  function isSupported(){
    return typeof window.showDirectoryPicker === 'function';
  }

  // ── Initialize: try to restore previous handle ──
  async function init(){
    if(!isSupported()) return;
    try{
      const handle = await _loadHandle();
      if(!handle) return;
      // Verify permission is still granted (silent check)
      const perm = await handle.queryPermission({mode:'readwrite'});
      if(perm === 'granted'){
        _dirHandle = handle;
        _enabled = true;
      }
    }catch(e){
      console.warn('[Sync] init failed:', e);
    }
  }

  // ── User picks a directory ──
  async function pickFolder(){
    if(!isSupported()) return false;
    try{
      const handle = await window.showDirectoryPicker({mode:'readwrite'});
      _dirHandle = handle;
      _enabled = true;
      await _saveHandle(handle);
      // Write immediately so the folder isn't empty
      await writeFile();
      return true;
    }catch(e){
      if(e.name !== 'AbortError') console.warn('[Sync] pickFolder:', e);
      return false;
    }
  }

  // ── Disconnect sync ──
  async function disconnect(){
    _dirHandle = null;
    _enabled = false;
    await _clearHandle();
  }

  // ── Write current state to synced file ──
  async function writeFile(){
    if(!_enabled || !_dirHandle) return;
    try{
      // Throttle: don't write more than once per 2 seconds
      const now = Date.now();
      if(_lastWriteTs && (now - _lastWriteTs) < 2000) return;
      _lastWriteTs = now;

      const perm = await _dirHandle.queryPermission({mode:'readwrite'});
      if(perm !== 'granted'){
        const req = await _dirHandle.requestPermission({mode:'readwrite'});
        if(req !== 'granted'){ _enabled = false; return; }
      }
      const payload = {
        app:'MyCars', version:APP_VERSION, schema:BACKUP_SCHEMA_VERSION,
        syncedAt: new Date().toISOString(),
        dataUpdatedAt: state.dataUpdatedAt || null,
        lang: state.lang,
        settings: state.settings,
        cars: state.cars,
        records: state.records,
        fuels: state.fuels,
        reminders: state.reminders,
        jobs: state.jobs,
      };
      const fileHandle = await _dirHandle.getFileHandle(FILENAME, {create:true});
      const writable = await fileHandle.createWritable();
      await writable.write(JSON.stringify(payload, null, 2));
      await writable.close();
      _suppressNextCheck = true;
    }catch(e){
      console.warn('[Sync] writeFile failed:', e);
    }
  }

  // ── Read synced file and check if newer ──
  async function checkForUpdate(){
    if(!_enabled || !_dirHandle) return;
    if(_suppressNextCheck){ _suppressNextCheck = false; return; }
    try{
      const perm = await _dirHandle.queryPermission({mode:'readwrite'});
      if(perm !== 'granted') return;
      let fileHandle;
      try{ fileHandle = await _dirHandle.getFileHandle(FILENAME); }
      catch{ return; } // file doesn't exist yet
      const file = await fileHandle.getFile();
      const text = await file.text();
      const remote = safeJsonParse(text);
      if(!remote || !remote.dataUpdatedAt) return;
      const localTs = state.dataUpdatedAt;
      if(!localTs) return; // no local data timestamp → nothing to compare
      const remoteDate = new Date(remote.dataUpdatedAt);
      const localDate = new Date(localTs);
      if(remoteDate <= localDate) return; // local is same or newer
      // Remote is newer → prompt user
      const cs = state.lang === 'cs';
      const remoteStr = remoteDate.toLocaleString(cs?'cs-CZ':'en-US');
      const localStr = localDate.toLocaleString(cs?'cs-CZ':'en-US');
      const msg = cs
        ? `V synchronizované složce byla nalezena novější záloha.\n\nZáloha: ${remoteStr}\nLokální data: ${localStr}\n\nNačíst novější data ze zálohy?`
        : `A newer backup was found in the synced folder.\n\nBackup: ${remoteStr}\nLocal data: ${localStr}\n\nLoad newer data from backup?`;
      if(!confirm(msg)) return;
      // Load the remote data
      const d = sanitizeImported(remote);
      state.cars = d.cars; state.records = d.records;
      state.fuels = d.fuels; state.reminders = d.reminders;
      state.jobs = d.jobs || [];
      if(d.settings) Object.assign(state.settings, d.settings);
      if(d.lang) state.lang = d.lang;
      state.dataUpdatedAt = remote.dataUpdatedAt;
      if(state.cars.length) state.currentCarId = state.cars[0].id;
      state.filterCat=''; state.search=''; state.fuelSearch='';
      _prevContentSig = _contentSig(); // reset change detection
      saveData();
      applyTheme();
      setLang(state.lang);
      renderAll();
      showToast(cs?'Data synchronizována':'Data synchronized','success');
    }catch(e){
      console.warn('[Sync] checkForUpdate failed:', e);
    }
  }

  // ── Public API ──
  return {
    isSupported, init, pickFolder, disconnect, writeFile, checkForUpdate,
    get enabled(){ return _enabled; },
    get folderName(){
      try{ return _dirHandle ? _dirHandle.name : null; }catch{ return null; }
    }
  };
})();

loadData();setLang(state.lang);setupDatePickers();

// ─── FILE SYNC STARTUP ───────────────────────────────────────
// Initialize the File System Access sync and check for newer remote data.
(async function(){
  try{
    await _sync.init();
    if(_sync.enabled){
      // Small delay to let the UI settle before prompting
      setTimeout(()=>{ _sync.checkForUpdate(); }, 1500);
    }
  }catch(e){ console.warn('[Sync] startup:', e); }
})();

// ─── NOTIFICATION SCHEDULER ───────────────────────────────────
// After startup (once the app settles) run a one-off check, then every 15 minutes.
// The interval only ticks while the tab is open — background push would require
// SW + Push API + a server, which is out of scope for this PWA.
setTimeout(function(){ try{ checkAndNotifyReminders(); }catch(_){} }, 2000);
setInterval(function(){ try{ checkAndNotifyReminders(); }catch(_){} }, 15 * 60 * 1000);
// When the user returns to the tab, re-check (a day may have passed)
document.addEventListener('visibilitychange', function(){
  if(document.visibilityState === 'visible'){
    try{ checkAndNotifyReminders(); }catch(_){}
    // Also check for newer synced data when returning to tab
    if(_sync.enabled) _sync.checkForUpdate();
  }
});

// ─── TABLE SCROLL INDICATOR ───────────────────────────────────
// Add class .scrollable to .table-scroll when content overflows horizontally (shows gradient)
function updateTableScrollIndicators(){
  document.querySelectorAll('.table-scroll').forEach(el=>{
    el.classList.toggle('scrollable', el.scrollWidth > el.clientWidth + 4);
  });
}
// Resize observer — reacts to window size changes
const _tableScrollObserver = new ResizeObserver(updateTableScrollIndicators);
// Observe #content-scroll so the observer also catches dynamically rendered tables
const _contentScrollEl = document.getElementById('content-scroll');
if(_contentScrollEl) _tableScrollObserver.observe(_contentScrollEl);
// Also call after every page render (hook into renderPage)
const _origRenderPage = renderPage;
renderPage = function(){ _origRenderPage.apply(this, arguments); setTimeout(updateTableScrollIndicators, 50); };

// ─── DATE-TRIPLE: inputmode for the mobile keyboard ─────────────
// All date-triple inputs in the static HTML — dynamically generated ones get
// inputmode via initDateTripleNav (called from openModal).
document.querySelectorAll('.date-triple input').forEach(inp=>{
  inp.setAttribute('inputmode','numeric');
});

// ─── CSV IMPORT ───────────────────────────────────────────────

function cmpTableSort(key){
  if(_cmpTableSort.key===key){
    _cmpTableSort.dir=_cmpTableSort.dir===1?-1:1;
  } else {
    _cmpTableSort={key, dir:1};
  }
  renderAnalytics();
}

let csvParsedRows = []; // parsing result, awaiting confirmation
let _cmpTableSort  = {key: null, dir: 1}; // comparison table sort state

function openCsvImportModal(){
  if(!state.cars.length){showToast('Nejprve přidej vozidlo','error');return;}
  const cs=state.lang==='cs';
  // Populate car select with optgroups
  const sel = document.getElementById('csv-car-select');
  const active = state.cars.filter(c=>!isCarArchived(c));
  const inactive = state.cars.filter(c=>isCarArchived(c));
  const carOpt = c => {
    const label=`${c.make||''} ${c.model||''}${c.plate?' ('+c.plate+')':''}`.trim();
    return `<option value="${esc(c.id)}">${esc(label)}</option>`;
  };
  let html=`<option value="" disabled selected>— ${cs?'Vyberte vozidlo':'Select vehicle'} —</option>`;
  if(active.length){
    html+=`<optgroup label="${cs?'Aktivní':'Active'}">`;
    html+=active.map(carOpt).join('');
    html+='</optgroup>';
  }
  if(inactive.length){
    html+=`<optgroup label="${cs?'Archiv':'Archive'}">`;
    html+=inactive.map(carOpt).join('');
    html+='</optgroup>';
  }
  sel.innerHTML=html;
  // Reset do kroku 1
  document.getElementById('csv-step-1').style.display = '';
  document.getElementById('csv-step-2').style.display = 'none';
  document.getElementById('csv-import-btn').style.display = 'none';
  document.getElementById('csv-filename').textContent = cs?'Žádný soubor nevybrán':'No file selected';
  // Reset typu na placeholder
  const typeEl = document.getElementById('csv-type');
  typeEl.value = '';
  csvTypeChanged();
  csvParsedRows = [];
  openModal('csv-modal');
}

// Resolves selected car → car ID; returns null when nothing selected
function _getCsvCarId(){
  const val=document.getElementById('csv-car-select').value;
  return val||null;
}

function csvTypeChanged(){
  const type = document.getElementById('csv-type').value;
  const hint = document.getElementById('csv-format-hint');
  if(!type){
    hint.innerHTML = `<span style="color:var(--text3)">Vyberte typ importu pro zobrazení očekávaného formátu.</span>`;
    return;
  }
  if(type === 'records'){
    hint.innerHTML = `<strong style="color:var(--text);display:block;margin-bottom:4px;">Očekávaný formát sloupců — Servisní záznamy:</strong>
      <code style="color:var(--accent);">Datum, Stav tachometru, Popis, Součástky, Jednotková cena, Celková cena, Kategorie</code><br>
      Datum DD.MM.RRRR · Ceny v Kč · Kategorie nepovinná → automaticky zařazena do nové kategorie`;
  } else {
    hint.innerHTML = `<strong style="color:var(--text);display:block;margin-bottom:4px;">Očekávaný formát sloupců — Tankování:</strong>
      <code style="color:var(--accent);">Datum, Typ paliva, Tankováno litrů, Cena za litr, Celková cena, Stav tachometru, …, Plná nádrž, Poznámka</code><br>
      Datum DD.MM.RRRR · Čísla s čárkou jako desetinným oddělovačem · Plná nádrž: Ano/Ne`;
  }
}

function handleCsvFile(event){
  const type = document.getElementById('csv-type').value;
  if(!type){ showToast('Nejprve vyberte typ importu','error'); event.target.value=''; return; }
  const file = event.target.files[0];
  if(!file) return;
  document.getElementById('csv-filename').textContent = file.name;
  // Reset file input so same file can be re-selected
  event.target.value = '';
  const reader = new FileReader();
  reader.onload = e => parseCsvPreview(e.target.result);
  reader.readAsText(file, 'UTF-8');
}

// ── Parsing utilities ─────────────────────────────────────────

// Strip whitespace (including \xa0) and "Kč", convert the Czech comma to a dot → number
function parseCzNum(s){
  if(!s) return 0;
  const clean = s.replace(/\xa0/g,'').replace(/\s/g,'').replace('Kč','').replace(',','.').trim();
  const n = parseFloat(clean);
  return isNaN(n) ? 0 : n;
}

// Strip \xa0 from the odometer and convert to int
function parseOdo(s){
  if(!s) return null;
  const clean = s.replace(/\xa0/g,'').replace(/\s/g,'').replace(',','.');
  const n = parseInt(clean);
  return isNaN(n) ? null : n;
}

// DD.MM.RRRR → YYYY-MM-DD
function csvDateToISO(s){
  if(!s || !s.trim()) return null;
  const m = s.trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if(!m) return null;
  return _vDate(`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`);
}

// Map textual fuel type to internal id
function csvFuelTypeToId(s){
  const v = (s||'').trim().toLowerCase();
  if(v.includes('diesel premium')) return 'dp';
  if(v.includes('diesel'))         return 'd';
  if(v.includes('lpg'))            return 'lpg';
  if(v.includes('elektr'))         return 'elec';
  if(v.includes('100'))            return 'p100';
  if(v.includes('98'))             return 'p98';
  if(v.includes('95+') || v.includes('95 +')) return 'p95p';
  if(v.includes('95') || v.includes('natural') || v.includes('e10')) return 'p95';
  return 'p95'; // fallback
}

// Simple CSV parsing (handles quoted fields with commas inside)
function parseCSV(text){
  const lines = text.replace(/\r\n/g,'\n').replace(/\r/g,'\n').split('\n').filter(l=>l.trim());
  const result = [];
  for(const line of lines){
    const row = [];
    let cur = '', inQ = false;
    for(let i=0; i<line.length; i++){
      const ch = line[i];
      if(ch==='"'){
        if(inQ&&line[i+1]==='"'){ cur+='"'; i++; }
        else inQ=!inQ;
        continue;
      }
      if(ch===',' && !inQ){ row.push(cur.trim()); cur=''; continue; }
      cur += ch;
    }
    row.push(cur.trim());
    result.push(row);
  }
  return result;
}

// ── Parsing and preview ───────────────────────────────────────

function parseCsvPreview(text){
  const type = document.getElementById('csv-type').value;
  const rows = parseCSV(text);
  if(rows.length < 2){ showToast('CSV soubor je prázdný nebo nečitelný','error'); return; }

  const headers = rows[0].map(h=>h.replace(/\xa0/g,' ').trim());
  const dataRows = rows.slice(1).filter(r=>r.some(c=>c.trim()));

  csvParsedRows = [];
  const errors = [];

  if(type === 'records'){
    parseCsvRecords(headers, dataRows, csvParsedRows, errors);
  } else {
    parseCsvFuel(headers, dataRows, csvParsedRows, errors);
  }

  renderCsvPreview(type, csvParsedRows, errors);
}

function parseCsvRecords(headers, dataRows, out, errors){
  // Flexible column mapping by header name
  const hi = name => headers.findIndex(h=>h.toLowerCase().includes(name.toLowerCase()));
  const iDatum    = hi('datum');
  const iTacho    = hi('tachom');
  const iPopis    = hi('popis');
  const iSouc     = hi('součástky');
  const iJedCena  = hi('jednotková');
  const iCelCena  = hi('celková');
  const iKat      = hi('kategorie');

  dataRows.forEach((row, i) => {
    const dateISO = csvDateToISO(row[iDatum]);
    const popis   = (iSouc>=0 ? row[iPopis] : row[iPopis]||'').trim();
    if(!popis){ errors.push(`Řádek ${i+2}: chybí popis — přeskočen`); return; }

    // Qty and price: try the unit price, fallback to total/qty
    const qty    = parseCzNum(row[iSouc]);
    const jedCena= parseCzNum(row[iJedCena]);
    const celCena= parseCzNum(row[iCelCena]);
    const finalQty   = qty || 1;
    const finalPrice = jedCena || (finalQty>0 ? celCena/finalQty : celCena);

    const kat = mapCatToNew((iKat>=0 && row[iKat]?.trim()) ? row[iKat].trim() : '');

    out.push({
      _ok: !!dateISO,
      _warn: !dateISO ? 'Datum chybí nebo je neplatné' : '',
      date:  dateISO || '',
      odo:   parseOdo(row[iTacho]),
      desc:  popis.slice(0,200),
      cat:   (kat||'').slice(0,80),
      qty:   finalQty,
      price: finalPrice,
      note:  '',
    });
  });
}

function parseCsvFuel(headers, dataRows, out, errors){
  const hi = name => headers.findIndex(h=>h.toLowerCase().includes(name.toLowerCase()));
  const iDatum  = hi('datum');
  const iTyp    = hi('typ');
  const iLitry  = hi('litrů');
  const iCena   = hi('celková');
  const iTacho  = hi('tachom');
  const iPlna   = hi('plná');
  const iPozmn  = hi('poznámka');

  dataRows.forEach((row, i) => {
    const dateISO = csvDateToISO(row[iDatum]);
    const liters  = parseCzNum(row[iLitry]);
    const cost    = parseCzNum(row[iCena]);
    if(!liters && !cost){ errors.push(`Řádek ${i+2}: chybí data — přeskočen`); return; }
    if(!Number.isFinite(liters)||!Number.isFinite(cost)||liters<0||cost<0){
      errors.push(`Řádek ${i+2}: neplatné množství nebo cena — přeskočen`);
      return;
    }

    const plna = (row[iPlna]||'').trim().toLowerCase();

    out.push({
      _ok:    !!dateISO,
      _warn:  !dateISO ? 'Datum chybí nebo je neplatné' : '',
      date:   dateISO || '',
      fuelTypeId: csvFuelTypeToId(row[iTyp]),
      liters,
      cost,
      odo:    parseOdo(row[iTacho]),
      fullTank: plna==='ano' || plna==='yes' || plna==='1',
      note:   (iPozmn>=0 ? row[iPozmn] : '').trim().slice(0,500),
    });
  });
}

// ── Preview rendering ──────────────────────────────────────────

function renderCsvPreview(type, rows, errors){
  document.getElementById('csv-step-1').style.display = 'none';
  document.getElementById('csv-step-2').style.display = '';

  const okCount  = rows.filter(r=>r._ok).length;
  const warnCount= rows.filter(r=>!r._ok).length;
  const carId    = _getCsvCarId();
  const existingCount = carId && type==='records'
    ? state.records.filter(r=>r.carId===carId).length
    : state.fuels.filter(f=>f.carId===carId).length;

  const overwriteWarn = existingCount>0
    ? `<div style="margin-bottom:8px;padding:9px 13px;border-radius:var(--radius-sm);background:var(--red-dim);border:1px solid var(--red);color:var(--red);font-size:.8rem;">
        ⚠ Importem se smažou <strong>${existingCount}</strong> stávající ${type==='records'?'záznamy':'tankování'} tohoto vozidla a nahradí se novými.
       </div>`
    : '';

  document.getElementById('csv-preview-info').innerHTML =
    overwriteWarn +
    `Nalezeno <strong>${rows.length}</strong> řádků — ` +
    `<span style="color:var(--green)">${okCount} OK</span>` +
    (warnCount ? ` · <span style="color:var(--accent)">${warnCount} s varováním</span>` : '');

  const errEl = document.getElementById('csv-preview-errors');
  errEl.innerHTML = errors.map(e=>`<div class="form-error" style="margin-bottom:3px;">${e}</div>`).join('');

  const thead = document.getElementById('csv-preview-head');
  const tbody = document.getElementById('csv-preview-body');

  if(type === 'records'){
    thead.innerHTML = `<tr><th>Datum</th><th>Tachometr</th><th>Popis</th><th>Ks</th><th class="td-right">Jedn. cena</th><th class="td-right">Celkem</th><th>Kategorie</th><th></th></tr>`;
    tbody.innerHTML = rows.map(r=>`
      <tr style="${!r._ok?'opacity:.5':''}">
        <td class="td-mono">${r.date?fmtDate(r.date):'<span style="color:var(--accent)">—</span>'}</td>
        <td class="td-mono td-muted">${r.odo!=null?fmtNum(r.odo):'—'}</td>
        <td>${esc(r.desc)}</td>
        <td>${r.qty}</td>
        <td class="td-right td-mono">${fmtMoney(r.price)}</td>
        <td class="td-right td-mono">${fmtMoney(r.qty*r.price)}</td>
        <td><span class="cat-badge" style="background:${CAT_COLORS[r.cat]||'#555'}22;color:${CAT_COLORS[r.cat]||'#aaa'}">${esc(r.cat)}</span></td>
        <td>${r._warn?`<span style="color:var(--accent);font-size:.7rem;">${esc(r._warn)}</span>`:''}</td>
      </tr>`).join('');
  } else {
    thead.innerHTML = `<tr><th>Datum</th><th>Tachometr</th><th>Palivo</th><th class="td-right">Litry</th><th class="td-right">Celkem</th><th>Plná</th><th>Poznámka</th><th></th></tr>`;
    tbody.innerHTML = rows.map(r=>`
      <tr style="${!r._ok?'opacity:.5':''}">
        <td class="td-mono">${r.date?fmtDate(r.date):'<span style="color:var(--accent)">—</span>'}</td>
        <td class="td-mono td-muted">${r.odo!=null?fmtNum(r.odo):'—'}</td>
        <td><span class="fuel-badge">${esc(fuelTypeLabel(r.fuelTypeId))}</span></td>
        <td class="td-right td-mono">${fmtNum(r.liters,2)} l</td>
        <td class="td-right td-mono">${fmtMoney(r.cost)}</td>
        <td>${r.fullTank?'<span style="color:var(--green)">✔</span>':'—'}</td>
        <td class="td-muted">${esc(r.note||'')}</td>
        <td>${r._warn?`<span style="color:var(--accent);font-size:.7rem;">${esc(r._warn)}</span>`:''}</td>
      </tr>`).join('');
  }

  document.getElementById('csv-import-btn').style.display = okCount > 0 ? '' : 'none';
  if(okCount === 0) showToast('Žádné platné řádky k importu','error');
}

// ── Import confirmation ────────────────────────────────────────

function confirmCsvImport(){
  const type  = document.getElementById('csv-type').value;
  const carId = _getCsvCarId();
  const validRows = csvParsedRows.filter(r=>r._ok);
  if(!carId){ showToast('Vyberte vozidlo ze seznamu','error'); return; }
  if(!validRows.length){ showToast('Žádné platné řádky','error'); return; }

  if(type === 'records'){
    // Remove existing service records for this vehicle before import
    const deletedCount = state.records.filter(r=>r.carId===carId).length;
    state.records = state.records.filter(r=>r.carId!==carId);
    validRows.forEach(r=>{
      state.records.push({
        id: uid(), carId,
        date: r.date, odo: r.odo||0,
        desc: r.desc, cat: r.cat,
        qty: r.qty, price: r.price,
        note: r.note,
        createdAt: new Date().toISOString(),
      });
    });
    showToast(`Importováno ${validRows.length} záznamů${deletedCount?` (smazáno ${deletedCount} stávajících)`:''}`, 'success');
  } else {
    // Remove existing fuel entries for this vehicle before import
    const deletedCount = state.fuels.filter(f=>f.carId===carId).length;
    state.fuels = state.fuels.filter(f=>f.carId!==carId);
    validRows.forEach(r=>{
      state.fuels.push({
        id: uid(), carId,
        date: r.date, odo: r.odo||0,
        fuelTypeId: r.fuelTypeId,
        liters: r.liters, cost: r.cost,
        fullTank: r.fullTank, note: r.note,
        createdAt: new Date().toISOString(),
      });
    });
    showToast(`Importováno ${validRows.length} tankování${deletedCount?` (smazáno ${deletedCount} stávajících)`:''}`, 'success');
  }

  saveData();
  closeModal('csv-modal');
  renderAll();
}

// ─── VEHICLE BRANDS & MODELS ─────────────────────────────────
const CAR_BRANDS = [
  // European mainstream
  'Abarth','Alfa Romeo','Audi','BMW','Citroën','CUPRA','Dacia','DS',
  'Ferrari','Fiat','Ford','Honda','Hyundai','Jaguar','Jeep','Kia',
  'Lamborghini','Lancia','Land Rover','Lexus','Maserati','Mazda',
  'Mercedes-Benz','MINI','Mitsubishi','Nissan','Opel','Peugeot',
  'Porsche','Renault','SEAT','Škoda','Smart','Subaru','Suzuki',
  'Tesla','Toyota','Volkswagen','Volvo',
  // Premium & sports
  'Aston Martin','Bentley','Bugatti','Ferrari','Koenigsegg','Lamborghini',
  'Lotus','Maserati','McLaren','Morgan','Pagani','Rimac','Rolls-Royce',
  'TVR','Wiesmann',
  // American
  'Buick','Cadillac','Chevrolet','Chrysler','Dodge','Ford','GMC',
  'Hummer','Jeep','Lincoln','Mercury','Oldsmobile','Pontiac','RAM','Rivian',
  // Asian — Japanese
  'Daihatsu','Honda','Infiniti','Isuzu','Lexus','Mazda','Mitsubishi',
  'Nissan','Subaru','Suzuki','Toyota',
  // Asian — Korean
  'Genesis','Hyundai','Kia','SsangYong',
  // Asian — Chinese
  'Aiways','BYD','Chery','GAC','Great Wall','Haval','Hongqi','JAC',
  'Lynk & Co','MG','NIO','Ora','Xpeng','Zeekr',
  // Asian — Other
  'Proton','Tata',
  // Eastern European & historical
  'Datsun','FSO','Lada','Liaz','Praga','Rover','Saab','Skoda',
  'Tatra','Trabant','Zastava','Škoda (historická)',
  // New brands & EV
  'Alpine','Fisker','Genesis','Polestar',
  // Vans & commercial (common in records)
  'Iveco','MAN','Vauxhall',
  // Rare / collector
  'AC','Ariel','Autobianchi','Avia','Bristol','Brilliance','De Tomaso',
  'Saturn','Wiesmann',
].filter((v,i,a)=>a.indexOf(v)===i).sort((a,b)=>a.localeCompare(b,'cs'));

const CAR_MODELS = {
  'Alfa Romeo':['33','75','145','146','147','155','156','159','164','166','Brera','GTA','GTV','Giulia','Giulietta','MiTo','Spider','Stelvio','Tonale'],
  'Audi':['A1','A2','A3','A4','A4 Allroad','A5','A6','A6 Allroad','A7','A8','e-tron','e-tron GT','Q2','Q3','Q4 e-tron','Q5','Q5 Sportback','Q6','Q7','Q8','Q8 e-tron','R8','RS3','RS4','RS5','RS6','RS7','RS Q3','RS Q8','S1','S3','S4','S5','S6','S7','S8','SQ5','SQ7','SQ8','TT','TTS','TT RS'],
  'BMW':['1','2','2 Active Tourer','3','3 GT','4','5','6','6 GT','7','8','i3','i4','i5','i7','iX','iX1','iX2','iX3','M1','M2','M3','M4','M5','M6','M8','X1','X2','X3','X3 M','X4','X4 M','X5','X5 M','X6','X6 M','X7','Z3','Z4'],
  'Citroën':['AX','Berlingo','BX','C-Elysee','C1','C2','C3','C3 Aircross','C3 Picasso','C4','C4 Cactus','C4 Picasso','C4 Spacetourer','C5','C5 Aircross','C5 X','C6','C8','C-Crosser','C-Zero','Jumper','Jumpy','Nemo','Saxo','Synergie','Xantia','XM','Xsara','Xsara Picasso','ZX'],
  'CUPRA':['Ateca','Born','Formentor','Leon','Terramar'],
  'Dacia':['Bigster','Dokker','Duster','Jogger','Logan','Lodgy','Sandero','Sandero Stepway','Spring'],
  'DS':['DS3','DS3 Crossback','DS4','DS5','DS7','DS7 Crossback','DS9'],
  'Fiat':['124 Spider','127','128','500','500L','500X','Albea','Barchetta','Bravo','Brava','Coupe','Croma','Doblo','Ducato','Freemont','Grande Punto','Idea','Linea','Marea','Multipla','Palio','Panda','Punto','Scudo','Sedici','Stilo','Tipo','Ulysse'],
  'Ford':['B-Max','C-Max','EcoSport','Edge','Escape','Everest','Explorer','F-150','Fiesta','Focus','Fusion','Galaxy','Grand C-Max','Ka','Ka+','Kuga','Maverick','Mondeo','Mustang','Mustang Mach-E','Puma','Ranger','S-Max','Tourneo','Transit','Transit Connect','Transit Custom','Transit Courier'],
  'Honda':['Accord','City','Civic','CR-V','CR-Z','e','e:Ny1','FR-V','HR-V','Insight','Jazz','Legend','Logo','NSX','Pilot','Prelude','Stream'],
  'Hyundai':['Bayon','Elantra','Getz','i10','i20','i20 N','i30','i30 N','i40','i50','IONIQ','IONIQ 5','IONIQ 6','IONIQ 9','ix20','ix35','ix55','Kona','Kona Electric','Nexo','Santa Cruz','Santa Fe','Sonata','Stargazer','Staria','Terracan','Trajet','Tucson','Veloster'],
  'Jaguar':['E-Pace','E-Type','F-Pace','F-Type','I-Pace','S-Type','X-Type','XE','XF','XJ','XK'],
  'Jeep':['Avenger','Cherokee','Commander','Compass','Gladiator','Grand Cherokee','Grand Wagoneer','Patriot','Renegade','Wrangler'],
  'Kia':['Carens','Carnival','Ceed','EV3','EV6','EV9','Magentis','Niro','Optima','Picanto','ProCeed','Rio','Sorento','Soul','Sportage','Stinger','Stonic','Venga','XCeed'],
  'Land Rover':['Defender','Discovery','Discovery Sport','Freelander','Range Rover','Range Rover Evoque','Range Rover Sport','Range Rover Velar'],
  'Lexus':['CT','ES','GS','GX','IS','LC','LM','LS','LX','NX','RC','RX','RZ','UX'],
  'Mazda':['2','3','5','6','BT-50','CX-3','CX-30','CX-5','CX-60','CX-7','CX-9','MX-3','MX-5','MX-30','RX-7','RX-8'],
  'Mercedes-Benz':['A','B','C','CLA','CLE','CLS','E','EQA','EQB','EQC','EQE','EQS','G','GL','GLA','GLB','GLC','GLE','GLK','GLS','ML','R','S','SL','SLC','SLK','Sprinter','V','Vaneo','Viano','Vito'],
  'MG':['3','4','5','6','7','EHS','HS','Marvel R','ZS','ZS EV'],
  'MINI':['Cabrio','Clubman','Cooper','Countryman','Coupe','Hatch','John Cooper Works','Paceman','Roadster'],
  'Mitsubishi':['3000 GT','ASX','Carisma','Colt','Eclipse','Eclipse Cross','Galant','Grandis','L200','L300','Lancer','Outlander','Pajero','Pajero Sport','Space Gear','Space Runner','Space Star','Space Wagon'],
  'Nissan':['100 NX','200 SX','350Z','370Z','Almera','Ariya','Frontier','GT-R','Juke','Leaf','Maxima','Micra','Murano','Navara','Note','Pathfinder','Patrol','Pixo','Primera','Pulsar','Qashqai','Serena','Sunny','Terrano','Tiida','X-Trail'],
  'Opel':['Adam','Agila','Ampera','Antara','Astra','Calibra','Cascada','Combo','Corsa','Crossland','Frontera','Grandland','Insignia','Kadett','Meriva','Mokka','Mokka-e','Movano','Omega','Rekord','Senator','Signum','Sintra','Tigra','Vectra','Vivaro','Zafira','Zafira Tourer'],
  'Peugeot':['1007','104','107','108','2008','204','205','206','207','207 CC','208','3008','301','305','306','307','308','405','406','407','408','4007','4008','5008','504','505','508','607','806','807','Bipper','Expert','Partner','RCZ','Rifter','Traveller'],
  'Polestar':['1','2','3','4','5','6'],
  'Porsche':['356','718 Boxster','718 Cayman','911','918','928','944','959','964','993','996','997','Boxster','Cayenne','Cayman','Macan','Panamera','Taycan'],
  'Renault':['Arkana','Austral','Captur','Clio','Espace','Express','Fluence','Freetrekker','Grand Modus','Grand Scenic','Kadjar','Kangoo','Koleos','Laguna','Latitude','Logan','Master','Megane','Megane E-Tech','Modus','Safrane','Scenic','Symbol','Trafic','Twingo','Twizy','Vel Satis','Wind','Zoe'],
  'SEAT':['Alhambra','Altea','Altea XL','Arona','Ateca','Cordoba','Exeo','Ibiza','Inca','Leon','Leon Cupra','Mii','Tarraco','Terra','Toledo'],
  'Škoda':['Citigo','Enyaq','Enyaq Coupé','Fabia','Fabia Combi','Fabia RS','Felicia','Kamiq','Karoq','Kodiaq','Octavia','Octavia Combi','Octavia RS','Rapid','Roomster','Scala','Superb','Superb Combi','Yeti'],
  'Smart':['#1','#3','EQ','ForFour','ForTwo','Roadster'],
  'Subaru':['BRZ','Forester','Impreza','Legacy','Levorg','Outback','SVX','Tribeca','WRX','XV'],
  'Suzuki':['Alto','Baleno','Celerio','Grand Vitara','Ignis','Jimny','Kizashi','Liana','S-Cross','Splash','Swift','SX4','Vitara','Wagon R+'],
  'Tesla':['Cybertruck','Model 3','Model S','Model X','Model Y','Roadster'],
  'Toyota':['Auris','Auris Hybrid','Avensis','Aygo','bZ4X','bZ3','C-HR','Camry','Carina','Celica','Corolla','Corolla Cross','FJ Cruiser','GR86','GR Yaris','Hilux','Land Cruiser','Picnic','Prius','Prius+','ProAce','ProAce City','RAV4','RAV4 Hybrid','Sequoia','Supra','Urban Cruiser','Verso','Verso-S','Yaris','Yaris Cross','Yaris GR'],
  'Volkswagen':['Amarok','Arteon','Beetle','Bora','Caddy','California','Caravelle','CC','Crafter','e-Golf','e-up!','Eos','Fox','Golf','Golf Alltrack','Golf Estate','Golf GTD','Golf GTI','Golf GTE','Golf R','Golf Variant','ID.3','ID.4','ID.5','ID.6','ID.7','ID. Buzz','Jetta','Lupo','Multivan','Passat','Passat Alltrack','Passat CC','Phaeton','Polo','Polo GTI','Scirocco','Sharan','T-Cross','T-Roc','Tiguan','Tiguan Allspace','Touareg','Touran','Transporter','up!'],
  'Volvo':['C30','C40','C70','S40','S60','S60 Cross Country','S80','S90','V40','V40 Cross Country','V50','V60','V60 Cross Country','V70','V90','V90 Cross Country','XC40','XC60','XC70','XC90'],
  'BYD':['Atto 3','Han','Sea Lion 6','Sea Lion 7','Seal','Sealion 6','Tang'],
  'Genesis':['G70','G80','G90','GV60','GV70','GV80'],
  'Cupra':['Ateca','Born','Formentor','Leon','Terramar'],
};


// ─── PWA — Service Worker registration ───────────────────────
// Only runs over HTTP/HTTPS — silently skipped on file:// so the
// app continues to work without any changes when opened directly.
(function registerServiceWorker() {
  // Skip on file:// — app works fine without SW
  if (location.protocol === 'file:') return;
  // Skip if SW not supported
  if (!('serviceWorker' in navigator)) return;
  // Skip on any origin that doesn't own a mycars-sw.js
  // (e.g. preview sandboxes, Claude, CodePen — avoids noisy 404 errors)
  // To activate PWA: serve all three files from the same HTTP/HTTPS origin.
  if (!['localhost', '127.0.0.1'].includes(location.hostname) &&
      !location.hostname.endsWith('.local') &&
      !location.hostname.endsWith('.home') &&
      !location.hostname.match(/^\d+\.\d+\.\d+\.\d+$/)) {
    // Not a LAN/local address — check if sw file likely exists by attempting
    // a HEAD request before registering to avoid a console 404 warning.
    fetch('./mycars-sw.js', { method: 'HEAD' })
      .then(r => { if (r.ok) doRegister(); })
      .catch(() => {}); // silently skip if not reachable
    return;
  }

  doRegister();
})();

function doRegister() {
  // Auto-reload when the new SW takes control (skipWaiting already called in SW)
  let _swRefreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!_swRefreshing) { _swRefreshing = true; location.reload(); }
  });

  window.addEventListener('load', () => {
    // Under CSP `require-trusted-types-for 'script'` the URL passed to
    // ServiceWorkerContainer.register() must be a TrustedScriptURL. Run it
    // through our `mycars-html` policy; fall back to the raw string when TT
    // is unavailable (Safari <17, etc.).
    const swUrl = window.__mycarsTT
      ? window.__mycarsTT.createScriptURL('./mycars-sw.js')
      : './mycars-sw.js';
    navigator.serviceWorker.register(swUrl)
      .then(reg => {
        console.log('[MyCars SW] registered, scope:', reg.scope);

        // Show a brief toast while the update downloads, then auto-reload kicks in
        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              showToast(
                state.lang === 'cs'
                  ? 'Nová verze — přenačítám…'
                  : 'New version — reloading…',
                'info'
              );
            }
          });
        });
      })
      .catch(err => console.warn('[MyCars SW] registration failed:', err));
  });
}

// ─── PWA — Install prompt ────────────────────────────────────
// The browser fires beforeinstallprompt when the PWA criteria are
// met. We capture it and surface an "Install" button in Settings.
let _pwaInstallPrompt = null;

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); // prevent the automatic mini-infobar
  _pwaInstallPrompt = e;
  // Reveal the install button in Settings if it is currently rendered
  const btn = document.getElementById('pwa-install-btn');
  if (btn) btn.style.display = '';
});

window.addEventListener('appinstalled', () => {
  _pwaInstallPrompt = null;
  const btn = document.getElementById('pwa-install-btn');
  if (btn) btn.closest('.settings-card').style.display = 'none';
  showToast(
    state.lang === 'cs' ? 'Aplikace nainstalována! ✓' : 'App installed! ✓',
    'success'
  );
});

function triggerPwaInstall() {
  if (!_pwaInstallPrompt) return;
  _pwaInstallPrompt.prompt();
  _pwaInstallPrompt.userChoice.then(choice => {
    if (choice.outcome === 'accepted') _pwaInstallPrompt = null;
  });
}

// ─── EVENT DELEGATION ────────────────────────────────────────
// Replaces every inline onclick/onchange/oninput/onkeydown attribute.
// Each element uses data-action / data-onchange / data-oninput / data-onkeydown
// plus optional data-id, data-page, data-col, data-dir, data-lang, data-theme,
// data-field, data-set, data-stop-propagation atributy.

// ── Wrapper functions for previously inline JS ───────────────────────
function confirmDeleteAll() {
  const cs = state.lang === 'cs';
  if (!confirm(cs ? 'Opravdu smazat veškerá data? Tuto akci nelze vzít zpět.' : 'Delete all data? This cannot be undone.')) return;
  state.cars = []; state.records = []; state.fuels = []; state.reminders = [];
  state.currentCarId = null;
  saveData(); renderAll(); showToast(cs ? 'Data smazána' : 'Data deleted', 'success');
}
function confirmDeleteOperational() {
  const cs = state.lang === 'cs';
  if (!confirm(cs ? 'Smazat všechny záznamy servisu a tankování? Vozidla zůstanou.' : 'Delete all service records and fuel entries? Vehicles will be kept.')) return;
  state.records = []; state.fuels = []; state.reminders = [];
  saveData(); renderAll(); showToast(cs ? 'Provozní data smazána' : 'Operational data deleted', 'success');
}
function clearSearchInput() {
  const el = document.getElementById('topbar-search');
  if (el) el.value = '';
  handleGlobalSearch('');
}
function triggerImportFile() { document.getElementById('import-file').click(); }
function triggerImportCsvFile() { document.getElementById('import-csv-file').click(); }
function setFilterCat(val) { state.filterCat = val; state.page = 1; renderRecords(); }
function setTireReminders(checked) { state.settings.tireReminders = checked; saveData(); renderPage(); }

// ── Notifications ───────────────────────────────────────────────
function _notifSupported(){ return typeof Notification!=='undefined'; }
function _notifPermission(){ return _notifSupported() ? Notification.permission : 'unsupported'; }
function renderNotificationsSettingsCard(cs){
  const supported = _notifSupported();
  const perm = _notifPermission();
  const enabled = !!state.settings.notificationsEnabled;
  const blocked = supported && perm==='denied';
  const disabled = !supported || blocked;
  let statusText = '';
  let statusColor = 'var(--text2)';
  if(!supported){ statusText = t('notif_unsupported'); }
  else if(blocked){ statusText = t('notif_blocked'); statusColor = 'var(--red)'; }
  else if(enabled && perm==='granted'){ statusText = cs?'Zapnuto':'Enabled'; statusColor = 'var(--green)'; }
  else { statusText = cs?'Vypnuto':'Disabled'; }
  return `
    <div class="settings-card settings-col-card">
      <div class="settings-card-title" style="margin-bottom:6px;">${t('notif_card_title')}</div>
      <div class="settings-card-desc" style="margin-bottom:12px;">${t('notif_card_desc')}</div>
      <div class="toggle-wrap">
        <label class="toggle">
          <input type="checkbox" id="setting-notifications"
            ${enabled && perm==='granted' ? 'checked' : ''}
            ${disabled ? 'disabled' : ''}
            data-onchange="setNotificationsEnabled">
          <span class="toggle-slider"></span>
        </label>
        <span class="toggle-label" style="color:${statusColor}">${statusText}</span>
      </div>
      ${blocked ? `<div class="settings-card-desc" style="margin-top:10px;color:var(--text2);font-size:.85rem;">${t('notif_grant_hint')}</div>` : ''}
      ${enabled && perm==='granted' ? `<div style="margin-top:12px;"><button type="button" class="btn btn-secondary" data-action="testNotification">${t('notif_test')}</button></div>` : ''}
    </div>
  `;
}
function setNotificationsEnabled(checked){
  const cs = state.lang === 'cs';
  if(!checked){
    state.settings.notificationsEnabled = false;
    saveData(); renderPage();
    return;
  }
  if(!_notifSupported()){
    showToast(t('notif_unsupported'), 'error');
    renderPage();
    return;
  }
  if(Notification.permission === 'granted'){
    state.settings.notificationsEnabled = true;
    saveData(); renderPage();
    setTimeout(checkAndNotifyReminders, 200);
    return;
  }
  if(Notification.permission === 'denied'){
    showToast(t('notif_blocked'), 'error');
    renderPage();
    return;
  }
  // permission === 'default' → request it
  Notification.requestPermission().then(function(p){
    if(p === 'granted'){
      state.settings.notificationsEnabled = true;
      saveData();
      showToast(t('notif_granted_toast'), 'success');
      setTimeout(checkAndNotifyReminders, 200);
    } else {
      state.settings.notificationsEnabled = false;
      saveData();
      showToast(t('notif_denied_toast'), 'error');
    }
    renderPage();
  }).catch(function(){
    state.settings.notificationsEnabled = false;
    saveData(); renderPage();
  });
}
function testNotification(){
  if(!_notifSupported() || Notification.permission !== 'granted') return;
  try {
    const n = new Notification('MyCars', { body: t('notif_test_body'), tag: 'mycars-test' });
    n.onclick = function(){ try { window.focus(); } catch(_){} this.close(); };
  } catch(_){}
}

// Computes (sc, body) for a reminder. Returns null when `ok` (nothing to notify).
// The logic must stay in sync with renderReminderCard (that is the primary source).
function _reminderNotifyPayload(rem){
  const cs = state.lang === 'cs';
  let sc = 'ok';
  let body = '';
  if(rem.type === 'km'){
    const odo = rem.carId ? getMaxOdo(rem.carId) : 0;
    const left = (rem.lastDone||0) + (rem.interval||0) - odo;
    if(left <= 0){ sc = 'due'; body = `${fmtNum(Math.abs(left))} km ${cs?'prošlé':'overdue'}`; }
    else if(left <= (rem.warnAt||1000)){ sc = 'warn'; body = `${fmtNum(left)} km ${cs?'zbývá':'left'}`; }
  } else if(rem.type === 'date' && rem.date){
    const nowD = new Date();
    const iso = rem.time ? `${rem.date}T${rem.time}:00` : `${rem.date}T12:00:00`;
    const d = new Date(iso);
    if(isNaN(d.getTime())) return null;
    if(rem.time){
      const diffMs = d - nowD;
      const diffDays = Math.round(diffMs/86400000);
      if(diffMs < 0){
        sc = 'due';
        const absH = Math.round(Math.abs(diffMs)/3600000);
        body = absH < 48 ? `${absH} h ${cs?'prošlé':'overdue'}` : `${Math.round(absH/24)} ${cs?'dní prošlé':'days overdue'}`;
      } else if(diffDays < 30){
        sc = 'warn';
        const totH = Math.round(diffMs/3600000);
        body = totH < 48 ? `${totH} h` : `${Math.round(totH/24)} ${cs?'dní':'days'}`;
      }
    } else {
      const today = new Date(); today.setHours(0,0,0,0);
      const diff = Math.round((d - today)/86400000);
      if(diff < 0){ sc = 'due'; body = `${Math.abs(diff)} ${cs?'dní prošlé':'days overdue'}`; }
      else if(diff < 30){ sc = 'warn'; body = `${diff} ${cs?'dní':'days'}`; }
    }
  }
  if(sc === 'ok') return null;
  return { sc, body };
}

function checkAndNotifyReminders(){
  if(!state.settings.notificationsEnabled) return;
  if(!_notifSupported() || Notification.permission !== 'granted') return;
  if(!Array.isArray(state.reminders) || !state.reminders.length) return;
  const cs = state.lang === 'cs';
  const now = Date.now();
  const DAY = 23 * 3600 * 1000; // anti-spam: max once per 23 h for the same reminder
  let dirty = false;
  for(const rem of state.reminders){
    if(rem.notify === false) continue;
    // Skip cars in storage/restoration (auto-reminders are generated elsewhere,
    // but for manual reminders too: a paused car should not be nagged)
    const car = rem.carId ? getCar(rem.carId) : null;
    if(car && isCarSuspended(car)) continue;
    // Anti-spam — if we recently notified this reminder, hold off
    if(rem.lastNotifiedAt){
      const last = new Date(rem.lastNotifiedAt).getTime();
      if(!isNaN(last) && (now - last) < DAY) continue;
    }
    const payload = _reminderNotifyPayload(rem);
    if(!payload) continue;
    const carLabel = car ? `${car.make||''} ${car.model||car.name||''}`.trim() : '';
    const prefix = payload.sc === 'due' ? '⚠ ' : '⏰ ';
    const title = `${prefix}${rem.name||(cs?'Připomínka':'Reminder')}`;
    const bodyParts = [];
    if(carLabel) bodyParts.push(carLabel);
    if(payload.body) bodyParts.push(payload.body);
    try {
      const n = new Notification(title, {
        body: bodyParts.join(' · '),
        tag: 'mycars-rem-' + rem.id,
        renotify: false,
      });
      n.onclick = function(){
        try { window.focus(); } catch(_){}
        try { showPage('reminders'); } catch(_){}
        this.close();
      };
      rem.lastNotifiedAt = new Date().toISOString();
      dirty = true;
    } catch(_){ /* notification may fail (e.g. quota) — stay silent */ }
  }
  if(dirty) saveData();
}
function setFuelSearchVal(val) { state.fuelSearch = val; state.fuelPage = 1; renderFuelPage(); }
function setRecordsSearch(val) { state.search = val; state.page = 1; renderRecords(); }
function acHide(field) {
  const list = document.getElementById('ac-' + field + '-list');
  setTimeout(() => { if (list) list.style.display = 'none'; }, 150);
}

// ── Click dispatcher ─────────────────────────────────────────
document.addEventListener('click', function _clickDispatch(e) {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  if (el.dataset.stopPropagation) e.stopPropagation();
  const d = el.dataset;
  switch (d.action) {
    // Navigation
    case 'showPage':            showPage(d.page); break;
    // Modals — open
    case 'openCarEdit':         openCarEdit(d.id); break;
    case 'openFuelModal':       openFuelModal(d.id); break;
    case 'openRecordModal':     openRecordModal(); break;
    case 'openReminderModal':   openReminderModal(); break;
    case 'testNotification':    testNotification(); break;
    case 'openCsvImportModal':  openCsvImportModal(); break;
    // Modals — close
    case 'closeModal':          closeModal(d.id); break;
    case 'closeRecordDetail':   closeRecordDetail(); break;
    // Saves
    case 'saveCar':             saveCar(); break;
    case 'saveFuel':            saveFuel(); break;
    case 'saveRecord':          saveRecord(); break;
    case 'saveRecordInline':    saveRecordInline(); break;
    case 'saveReminder':        saveReminder(); break;
    case 'cancelCarEdit':       cancelCarEdit(); break;
    case 'wizardNext':          wizardNext(); break;
    case 'wizardBack':          wizardBack(); break;
    // Deletes
    case 'deleteCar':           deleteCar(); break;
    case 'archiveCar':          archiveCar(d.id); break;
    case 'unarchiveCar':        unarchiveCar(d.id); break;
    case 'deleteFuel':          deleteFuel(d.id); break;
    case 'deleteRecord':        deleteRecord(d.id); break;
    case 'deleteReminder':      deleteReminder(d.id); break;
    case 'deleteJob':           deleteJob(d.id); break;
    case 'confirmDeleteAll':         confirmDeleteAll(); break;
    case 'confirmDeleteOperational': confirmDeleteOperational(); break;
    // File Sync
    case 'syncPickFolder':      _sync.pickFolder().then(ok=>{ if(ok) renderPage(); }); break;
    case 'syncDisconnect':      _sync.disconnect().then(()=> renderPage()); break;
    case 'syncWriteNow':        _sync.writeFile().then(()=> showToast(state.lang==='cs'?'Záloha uložena':'Backup saved','success')); break;
    // Jobs (Service)
    case 'openJobModal':        openJobModal(d.id); break;
    case 'saveJob':             saveJob(); break;
    case 'setJobStatus':        setJobStatus(d.id, d.status); break;
    case 'toggleJobTask':       toggleJobTask(d.id, Number(d.idx)); break;
    case 'convertJobToRecord':  convertJobToRecord(d.id); break;
    case 'addJobTask':          addJobTask(); break;
    case 'removeJobModalTask':  removeJobModalTask(Number(d.idx)); break;
    case 'toggleJobSection':    toggleJobSection(d.id); break;
    case 'toggleArchiveSection':      toggleArchiveSection(); break;
    case 'toggleRemindersSuspended':  toggleRemindersSuspended(); break;
    // Data
    case 'exportData':          exportData(); break;
    case 'triggerImportFile':   triggerImportFile(); break;
    case 'triggerImportCsvFile':triggerImportCsvFile(); break;
    case 'confirmCsvImport':    confirmCsvImport(); break;
    // Sorting / paging
    case 'sortBy':              sortBy(d.col); break;
    case 'fuelSortBy':          fuelSortBy(d.col); break;
    case 'changePage':          changePage(Number(d.dir)); break;
    case 'changeFuelPage':      changeFuelPage(Number(d.dir)); break;
    // Car / record selection
    case 'selectCar':           selectCar(d.id); break;
    case 'selectRecord':        selectRecord(d.id); break;
    case 'selectAnalyticsCar':  selectAnalyticsCar(d.id); break;
    case 'selectRemindersCar':  selectRemindersCar(d.id); break;
    case 'selectDiaryCar':      selectDiaryCar(d.id); break;
    case 'setAnalyticsTab':     setAnalyticsTab(d.tab); break;
    case 'toggleDiaryCat':      toggleDiaryCat(d.cat); break;
    case 'clearDiaryCats':      clearDiaryCats(); break;
    case 'cmpTableSort':        cmpTableSort(d.key); break;
    case 'switchCar':           switchCar(d.id); break;
    // UI toggles
    case 'toggleSidebar':       toggleSidebar(); break;
    case 'toggleSearchOverlay': toggleSearchOverlay(); break;
    case 'clearSearchOverlay':  clearSearchOverlay(); break;
    case 'clearSearchInput':    clearSearchInput(); break;
    case 'closeCswMenu':        closeCswMenu(); break;
    case 'toggleCswMenu':       toggleCswMenu(); break;
    case 'toggleChartTooltip':  toggleChartTooltip(el); break;
    case 'toggleEditSection':   toggleEditSection(d.id); break;
    case 'noteTab':             setNoteTab(d.mode); break;
    // Settings
    case 'setLang':             setLang(d.lang); break;
    case 'setTheme':            setTheme(d.theme); break;
    case 'triggerPwaInstall':   triggerPwaInstall(); break;
    case 'copyVin': {
      const vin = document.getElementById('c-vin')?.value?.trim();
      if (!vin) { showToast(state.lang==='cs'?'VIN není vyplněn':'VIN is empty','error'); break; }
      navigator.clipboard.writeText(vin)
        .then(()  => showToast(state.lang==='cs'?'VIN zkopírován':'VIN copied','success'))
        .catch(() => showToast(state.lang==='cs'?'Kopírování selhalo':'Copy failed','error'));
      break;
    }
  }
});

// ── Change dispatcher ────────────────────────────────────────
document.addEventListener('change', function _changeDispatch(e) {
  const el = e.target.closest('[data-onchange]');
  if (!el) return;
  switch (el.dataset.onchange) {
    case 'importData':              importData(e); break;
    case 'handleCsvFile':           handleCsvFile(e); break;
    case 'csvTypeChanged':          csvTypeChanged(); break;
    case 'prefillReminderFromCar':  prefillReminderFromCar(el.value); break;
    case 'toggleReminderType':      toggleReminderType(); break;
    case 'toggleTyreMode':          toggleTyreMode(); break;
    case 'toggleTyreSame':          toggleTyreSame(el.dataset.set); break;
    case 'setFilterCat':            setFilterCat(el.value); break;
    case 'setTireReminders':        setTireReminders(el.checked); break;
    case 'setNotificationsEnabled': setNotificationsEnabled(el.checked); break;
    case 'saveCarEditDrivetrain':   saveCarEditDrivetrain(); break;
    case 'toggleSaleFields':        toggleSaleFields(); break;
    case 'toggleJobModalTask':      toggleJobModalTask(Number(el.dataset.idx), el.checked); break;
  }
});

// ── Input dispatcher ─────────────────────────────────────────
document.addEventListener('input', function _inputDispatch(e) {
  const el = e.target.closest('[data-oninput]');
  if (!el) return;
  switch (el.dataset.oninput) {
    case 'handleGlobalSearch':     handleGlobalSearch(el.value); break;
    case 'handleGlobalSearchSync': handleGlobalSearch(el.value); syncDesktopSearch(el.value); break;
    case 'setFuelSearch':          setFuelSearchVal(el.value); break;
    case 'setRecordsSearch':       setRecordsSearch(el.value); break;
    case 'setDiarySearch':         setDiarySearch(el.value); break;
    case 'acFilter':               acFilter(el.dataset.field); break;
    case 'validateSpeedIndex':     validateSpeedIndex(el); break;
    case 'updateJobModalTask':     updateJobModalTask(Number(el.dataset.idx), el.value); break;
  }
});

// ── Keydown dispatcher ───────────────────────────────────────
document.addEventListener('keydown', function _keydownDispatch(e) {
  const el = e.target.closest('[data-onkeydown]');
  if (!el) return;
  switch (el.dataset.onkeydown) {
    case 'acKey': acKey(e, el.dataset.field); break;
  }
});

// ── Focus dispatcher ────────────────────────────────────────────
document.addEventListener('focus', function _focusDispatch(e) {
  const el = e.target.closest('[data-onfocus]');
  if (!el) return;
  switch (el.dataset.onfocus) {
    case 'acFilter': acFilter(el.dataset.field); break;
  }
}, true);

// ── Blur dispatcher ────────────────────────────────────────────
document.addEventListener('blur', function _blurDispatch(e) {
  const el = e.target.closest('[data-onblur]');
  if (!el) return;
  switch (el.dataset.onblur) {
    case 'acHide': acHide(el.dataset.field); break;
  }
}, true);
