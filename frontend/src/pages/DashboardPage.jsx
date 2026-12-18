import React, { useState } from 'react';
import { useConvoy } from '../context/ConvoyContext';
import { useAuth } from '../context/AuthContext';

export const DashboardPage = () => {
  const {
    convoy,
    expenses,
    ledgerMetrics,
    photos,
    setIsAddBillOpen,
    setIsQROpen,
    triggerSOS,
    settleBalance,
    exportCSV,
    toggleGateMode,
    regenToken,
    setSelectedPhoto,
    setRiderToKick,
  } = useConvoy();

  const { isGroupCreator, user } = useAuth();
  const [copied, setCopied] = useState(false);
  const [mapZoom, setMapZoom] = useState(1);
  const [liveBroadcast, setLiveBroadcast] = useState(true);

  const inviteUrl = convoy?.inviteUrl || 'wayfarer.app/join/pcr-ride-9042';

  const copyTripLink = () => {
    navigator.clipboard.writeText(`https://${inviteUrl}`).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    });
  };

  const ridersCount = convoy?.riders?.length || 8;

  return (
    <div class="flex flex-col w-full pb-12">
      <div class="w-full px-4 md:px-gutter-lg max-w-[1440px] mx-auto py-space-md space-y-space-lg">
        
        {/* Top Breadcrumb & Status Ribbon */}
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-space-sm pb-space-xs">
          <div class="flex flex-wrap items-center gap-space-sm text-on-surface-variant font-mono-data text-mono-data text-label-sm">
            <span class="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-semibold text-label-sm">
              <span class="w-2 h-2 rounded-full bg-primary animate-ping"></span>
              TELEMETRY LIVE
            </span>
            <span>/</span>
            <span>SECTOR: {convoy?.sector || 'SIERRA CASCADE PASS'}</span>
            <span>/</span>
            <span class="text-on-surface font-semibold">
              DAY {String(convoy?.dayCurrent || 3).padStart(2, '0')} OF {String(convoy?.daysTotal || 5).padStart(2, '0')}
            </span>
          </div>

          <div class="flex items-center gap-space-md">
            <div class="flex items-center gap-2 text-on-surface-variant font-label-md text-label-md">
              <span class="material-symbols-outlined text-primary text-[18px]">cloud</span>
              <span>{convoy?.weather || '19°C Dry Asphalt • Wind 8kt WNW'}</span>
            </div>
            <div class="h-4 w-px bg-outline-variant/50 hidden md:block"></div>
            <span class="font-mono-data text-mono-data text-label-sm px-2 py-1 rounded bg-surface-container text-on-surface-variant">
              Sync: Starlink Active
            </span>
          </div>
        </div>

        {/* Section 1: Trip Command Header & Captain Invite Bento */}
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-space-md">
          
          {/* Main Trip Details Card (7 Cols) */}
          <div class="lg:col-span-7 bg-surface-container-lowest rounded-xl p-6 md:p-space-lg shadow-sm flex flex-col justify-between relative overflow-hidden border border-outline-variant/20">
            <div class="absolute -right-16 -top-16 w-56 h-56 bg-primary-fixed/30 rounded-full blur-3xl pointer-events-none"></div>
            
            <div>
              <div class="flex flex-wrap items-center gap-space-sm mb-space-xs">
                <span class="px-2.5 py-1 rounded-full bg-surface-container font-mono-data text-label-sm text-on-surface-variant uppercase tracking-wider">
                  {convoy?.badge || 'PCT Expedition Run'}
                </span>
                <span class="px-2.5 py-1 rounded-full bg-secondary-container/20 text-on-secondary-container font-label-sm text-label-sm font-semibold flex items-center gap-1">
                  <span class="material-symbols-outlined text-[14px]">local_fire_department</span>
                  {convoy?.subBadge || 'High Sierra Traverse'}
                </span>
                {isGroupCreator && (
                  <span class="px-2 py-0.5 rounded-full bg-primary text-on-primary text-[11px] font-mono-data font-bold">
                    CAPTAIN ADMIN ACTIVE
                  </span>
                )}
              </div>

              <h1 class="font-display-lg text-headline-xl md:text-display-lg text-on-surface font-bold tracking-tight mt-space-xs">
                {convoy?.title || 'Pacific Crest Ridge Ride'}
              </h1>
              <p class="font-body-lg text-body-lg text-on-surface-variant mt-space-xs">
                {convoy?.distanceTarget || 640} km • {ridersCount} Riders in Convoy • Day {convoy?.dayCurrent || 3} of {convoy?.daysTotal || 5} • Base: Mammoth Lakes, CA
              </p>
            </div>

            {/* Metric Badges Row */}
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-space-sm mt-space-lg pt-space-md bg-surface-container-low rounded-lg p-space-md">
              <div>
                <span class="font-label-sm text-label-sm text-on-surface-variant block uppercase">Route Target</span>
                <span class="font-headline-md text-headline-md font-bold text-on-surface">{convoy?.distanceTarget || 640} km</span>
                <span class="font-mono-data text-label-sm text-primary flex items-center gap-0.5">
                  {convoy?.distanceDone || 384} km done
                </span>
              </div>
              <div>
                <span class="font-label-sm text-label-sm text-on-surface-variant block uppercase">Convoy Formation</span>
                <span class="font-headline-md text-headline-md font-bold text-on-surface">{ridersCount} Bikes</span>
                <span class="font-mono-data text-label-sm text-primary flex items-center gap-0.5">0 Deficits</span>
              </div>
              <div>
                <span class="font-label-sm text-label-sm text-on-surface-variant block uppercase">Lead Pace</span>
                <span class="font-headline-md text-headline-md font-bold text-on-surface">{convoy?.leadPace || '62 km/h'}</span>
                <span class="font-mono-data text-label-sm text-on-surface-variant">Rolling avg</span>
              </div>
              <div>
                <span class="font-label-sm text-label-sm text-on-surface-variant block uppercase">Next Muster</span>
                <span class="font-headline-md text-headline-md font-bold text-secondary truncate block">
                  {convoy?.nextMuster || 'Tioga Pass'}
                </span>
                <span class="font-mono-data text-label-sm text-on-surface-variant">
                  in {convoy?.nextMusterDistance || '14.2 km'}
                </span>
              </div>
            </div>
          </div>

          {/* Captain Invite Dispatch Card (5 Cols) */}
          <div class="lg:col-span-5 bg-surface-container-lowest rounded-xl p-6 md:p-space-lg shadow-sm flex flex-col justify-between relative border border-outline-variant/20">
            <div>
              <div class="flex items-start justify-between">
                <div class="flex items-center gap-space-sm">
                  <div class="w-10 h-10 rounded-lg bg-primary-container flex items-center justify-center text-on-primary-container shadow-xs">
                    <span class="material-symbols-outlined text-[22px]">link</span>
                  </div>
                  <div>
                    <h2 class="font-headline-sm text-headline-sm font-bold text-on-surface leading-snug">
                      Rider Convoy Access
                    </h2>
                    <span class="font-label-sm text-label-sm text-on-surface-variant font-mono-data">
                      Token active • Auto-rotates 48h
                    </span>
                  </div>
                </div>

                <button
                  onClick={regenToken}
                  class="p-2 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors"
                  title="Regenerate Passphrase"
                >
                  <span class="material-symbols-outlined text-[18px]">cached</span>
                </button>
              </div>

              <div class="mt-space-md space-y-space-sm">
                <label class="font-label-sm text-label-sm text-on-surface-variant block">Encrypted Invite Link</label>
                <div class="flex items-center gap-space-xs bg-surface-container-low p-1.5 rounded-lg border border-outline-variant/30">
                  <input
                    class="bg-transparent font-mono-data text-mono-data text-on-surface px-space-sm w-full outline-none font-medium"
                    readOnly
                    value={inviteUrl}
                  />
                  <button
                    onClick={copyTripLink}
                    class="px-space-md py-1.5 rounded bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md flex items-center gap-1 transition-all active:scale-95 shadow-xs whitespace-nowrap"
                  >
                    <span class="material-symbols-outlined text-[16px]">content_copy</span>
                    <span>{copied ? 'Copied!' : 'Copy'}</span>
                  </button>
                  <button
                    onClick={() => setIsQROpen(true)}
                    class="p-1.5 rounded bg-surface-container hover:bg-surface-container-high text-on-surface transition-colors"
                    title="Display QR Code"
                  >
                    <span class="material-symbols-outlined text-[18px]">qr_code_2</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Gate Mode & Live Riders List */}
            <div class="mt-space-md pt-space-sm flex items-center justify-between border-t border-outline-variant/30">
              <div class="flex items-center gap-space-xs">
                <label class="relative inline-flex items-center cursor-pointer">
                  <input
                    checked={Boolean(convoy?.gateApprovalReq)}
                    onChange={(e) => toggleGateMode(e.target.checked)}
                    class="sr-only peer"
                    type="checkbox"
                  />
                  <div class="w-9 h-5 bg-surface-container peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-on-surface after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
                </label>
                <span class="font-label-sm text-label-sm text-on-surface font-medium">
                  {convoy?.gateApprovalReq ? 'Captain Approval Req.' : 'Instant Join Enabled'}
                </span>
              </div>

              <div class="flex items-center gap-2">
                <div class="flex -space-x-2 overflow-hidden">
                  {convoy?.riders?.slice(0, 4).map((r, i) => (
                    <img
                      key={i}
                      src={r.avatar}
                      alt={r.name}
                      class="w-7 h-7 rounded-full object-cover ring-2 ring-white"
                      title={r.name}
                    />
                  ))}
                  {ridersCount > 4 && (
                    <div class="w-7 h-7 rounded-full bg-inverse-surface text-inverse-on-surface flex items-center justify-center font-bold text-[11px] shadow-xs">
                      +{ridersCount - 4}
                    </div>
                  )}
                </div>
                <span class="font-label-sm text-label-sm text-primary font-semibold">
                  {ridersCount} Connected
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Real-time Live Convoy Viewport (Google Maps Canvas & HUD) */}
        <div class="bg-surface-container-lowest rounded-xl shadow-sm p-space-md relative overflow-hidden border border-outline-variant/20">
          
          {/* Header Bar inside Map Viewport */}
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm mb-space-sm px-space-xs">
            <div class="flex items-center gap-space-sm">
              <div class="w-3 h-3 rounded-full bg-primary animate-pulse"></div>
              <span class="font-headline-sm text-headline-sm font-bold text-on-surface">
                Live Convoy Telemetry View
              </span>
              <span class="px-2 py-0.5 rounded bg-surface-container font-mono-data text-label-sm text-on-surface-variant">
                SR-120 West Corridor
              </span>
            </div>

            <div class="flex items-center gap-space-sm">
              <div class="flex items-center gap-2 px-3 py-1 bg-surface-container-low rounded-lg">
                <span class="w-2 h-2 rounded-full bg-primary"></span>
                <span class="font-label-sm text-label-sm font-semibold text-on-surface">
                  Convoy: Cohesive (2.1 km Span)
                </span>
              </div>
              <button
                onClick={() => triggerSOS('Convoy Emergency Distress Beacon')}
                class="px-space-md py-1.5 rounded-lg bg-error text-on-error hover:bg-error/90 font-label-md text-label-md font-semibold flex items-center gap-1.5 transition-colors shadow-xs active:scale-95"
              >
                <span class="material-symbols-outlined text-[16px]">e911_emergency</span>
                <span>SOS Beacon</span>
              </button>
            </div>
          </div>

          {/* Main GIS Container */}
          <div
            class="relative w-full h-[460px] md:h-[520px] rounded-lg overflow-hidden bg-surface-container-high shadow-inner bg-cover bg-center select-none transition-transform"
            style={{
              backgroundImage: `url('https://lh3.googleusercontent.com/aida-public/AB6AXuAZVABuNeg_m3fmvm2Kn3zYsbokR92EHCtx2oIekknD1fghq-ByqdVl2HT1aFEHWXHgyDaAh5UvJZERmnl8dORbV6uRAnyuObEF_dqFMaUYW_M-wE5XOV_oK0_9qoPoyha1_svWBmaI_lenv8oUdqz0a8OzrpSMcfZvAc6osbA7t6A00gDb7HWNqZ1MpHDuKAinzGo2HekOkC3SwkgKi0SrjF1WbN2KyMc98axAiGT8GnoTzhUj98A')`,
              transform: `scale(${mapZoom})`,
              transformOrigin: 'center center',
            }}
          >
            {/* Ambient SVG Map Overlay: Elevation contours, Route Line & Waypoints */}
            <svg class="absolute inset-0 w-full h-full pointer-events-none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="routeGradient" x1="0%" x2="100%" y1="0%" y2="0%">
                  <stop offset="0%" stopColor="#006948" stopOpacity="0.9"></stop>
                  <stop offset="65%" stopColor="#00855d" stopOpacity="0.9"></stop>
                  <stop offset="100%" stopColor="#fea619" stopOpacity="0.9"></stop>
                </linearGradient>
              </defs>
              <path
                d="M -50 200 C 150 160 300 240 500 180 S 750 220 1100 150 S 1400 200 1600 170"
                fill="none"
                opacity="0.4"
                stroke="#bccac0"
                strokeDasharray="4 4"
                strokeWidth="1.2"
              ></path>
              <path
                d="M 80 410 C 220 370, 310 320, 480 290 S 760 210, 940 160 S 1180 130, 1380 90"
                fill="none"
                stroke="url(#routeGradient)"
                strokeLinecap="round"
                strokeWidth="5"
              ></path>
            </svg>

            {/* Interactive Rider Pin 1: Marcus (Lead) */}
            <div class="absolute top-[28%] left-[65%] transform -translate-x-1/2 -translate-y-1/2 cursor-pointer group z-20">
              <div class="relative flex items-center justify-center">
                <div class="w-10 h-10 rounded-full bg-primary/30 animate-ping absolute"></div>
                <div class="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-lg font-bold border-2 border-white transition-transform group-hover:scale-110">
                  <span class="material-symbols-outlined text-[18px]">sports_motorsports</span>
                </div>
              </div>
              <div class="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 hidden group-hover:flex flex-col bg-surface-container-lowest p-2 rounded-lg shadow-xl whitespace-nowrap z-30 border border-outline-variant/30">
                <div class="flex items-center gap-1.5">
                  <span class="w-2 h-2 rounded-full bg-primary"></span>
                  <span class="font-headline-sm text-label-md font-bold text-on-surface">Marcus Vance (Lead)</span>
                </div>
                <span class="text-[11px] font-mono-data text-on-surface-variant">64 km/h • BMW R1250GS • Point</span>
              </div>
            </div>

            {/* Interactive Rider Pin 2: Elena (Mid-Pack) */}
            <div class="absolute top-[45%] left-[52%] transform -translate-x-1/2 -translate-y-1/2 cursor-pointer group z-20">
              <div class="relative flex items-center justify-center">
                <div class="w-8 h-8 rounded-full bg-tertiary text-on-tertiary flex items-center justify-center shadow-md font-bold text-label-sm border-2 border-white transition-transform group-hover:scale-110">
                  E
                </div>
              </div>
              <div class="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 hidden group-hover:flex flex-col bg-surface-container-lowest p-2 rounded-lg shadow-xl whitespace-nowrap z-30 border border-outline-variant/30">
                <span class="font-headline-sm text-label-md font-bold text-on-surface">Elena Rostova</span>
                <span class="text-[11px] font-mono-data text-on-surface-variant">61 km/h • Ténéré 700 • +32m gap</span>
              </div>
            </div>

            {/* Interactive Rider Pin 3: David (Sweep) */}
            <div class="absolute top-[62%] left-[34%] transform -translate-x-1/2 -translate-y-1/2 cursor-pointer group z-20">
              <div class="relative flex items-center justify-center">
                <div class="w-8 h-8 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shadow-md font-bold text-label-sm border-2 border-white transition-transform group-hover:scale-110">
                  <span class="material-symbols-outlined text-[16px]">build</span>
                </div>
              </div>
              <div class="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 hidden group-hover:flex flex-col bg-surface-container-lowest p-2 rounded-lg shadow-xl whitespace-nowrap z-30 border border-outline-variant/30">
                <span class="font-headline-sm text-label-md font-bold text-on-surface">Dave Miller (Sweeper)</span>
                <span class="text-[11px] font-mono-data text-on-surface-variant">58 km/h • Tail Guard (+145m)</span>
              </div>
            </div>

            {/* Destination Flag */}
            <div class="absolute top-[18%] left-[86%] transform -translate-x-1/2 -translate-y-1/2 z-20">
              <div class="flex flex-col items-center">
                <div class="px-2 py-0.5 rounded bg-inverse-surface text-inverse-on-surface font-mono-data text-[11px] font-semibold shadow-md whitespace-nowrap mb-1">
                  Tioga Pass Fuel (14.2 km)
                </div>
                <div class="w-7 h-7 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shadow-lg">
                  <span class="material-symbols-outlined text-[16px]">local_gas_station</span>
                </div>
              </div>
            </div>

            {/* Floating Map HUD Controls (Top Left) */}
            <div class="absolute top-4 left-4 bg-surface-container-lowest/95 backdrop-blur-md rounded-lg p-space-sm shadow-md flex items-center gap-space-sm z-20">
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-primary text-[20px]">explore</span>
                <div class="flex flex-col">
                  <span class="font-label-sm text-label-sm text-on-surface font-bold">
                    {convoy?.bearing || 'Bearing 284° WNW'}
                  </span>
                  <span class="font-mono-data text-[11px] text-on-surface-variant">
                    {convoy?.elevation || 'Elev: 2,410m MSL'}
                  </span>
                </div>
              </div>
              <div class="h-6 w-px bg-outline-variant/40"></div>
              <div class="flex items-center gap-1.5">
                <label class="font-label-sm text-label-sm text-on-surface-variant">Live Broadcast</label>
                <input
                  checked={liveBroadcast}
                  onChange={(e) => setLiveBroadcast(e.target.checked)}
                  class="w-4 h-4 accent-primary cursor-pointer"
                  type="checkbox"
                />
              </div>
            </div>

            {/* Floating Map Zoom Pill (Bottom Right) */}
            <div class="absolute bottom-4 right-4 bg-surface-container-lowest/95 backdrop-blur-md rounded-lg shadow-md p-1 flex items-center gap-1 z-20">
              <button
                onClick={() => setMapZoom((prev) => Math.min(prev + 0.15, 1.6))}
                class="w-8 h-8 rounded hover:bg-surface-container flex items-center justify-center text-on-surface transition-colors"
                title="Zoom in"
              >
                <span class="material-symbols-outlined text-[18px]">add</span>
              </button>
              <div class="h-4 w-px bg-outline-variant/40"></div>
              <button
                onClick={() => setMapZoom((prev) => Math.max(prev - 0.15, 0.85))}
                class="w-8 h-8 rounded hover:bg-surface-container flex items-center justify-center text-on-surface transition-colors"
                title="Zoom out"
              >
                <span class="material-symbols-outlined text-[18px]">remove</span>
              </button>
              <div class="h-4 w-px bg-outline-variant/40"></div>
              <button
                onClick={() => setMapZoom(1)}
                class="w-8 h-8 rounded hover:bg-surface-container flex items-center justify-center text-on-surface transition-colors"
                title="Center Convoy"
              >
                <span class="material-symbols-outlined text-[18px]">my_location</span>
              </button>
            </div>
          </div>

          {/* Live Convoy Roster Feed Bar */}
          <div class="mt-space-md grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-space-xs font-mono-data text-label-sm">
            {convoy?.riders?.map((rider, index) => (
              <div
                key={rider.id || index}
                class="p-2 rounded-lg bg-surface-container-low flex flex-col justify-between border border-outline-variant/20 hover:border-primary/40 transition-colors"
              >
                <div>
                  <div class="flex items-center justify-between">
                    <span class="font-bold text-on-surface truncate text-[12px]">
                      {index + 1}. {rider.name}
                    </span>
                    <span
                      class={`w-2 h-2 rounded-full ${
                        rider.role === 'captain'
                          ? 'bg-primary'
                          : rider.status === 'Sweep'
                          ? 'bg-secondary'
                          : 'bg-primary'
                      }`}
                    ></span>
                  </div>
                  <span class="text-on-surface-variant text-[10px] block mt-1">
                    {rider.speed} • {rider.gap}
                  </span>
                </div>

                {/* Extra Option for Group Creator: Kick Out Rider */}
                {isGroupCreator && rider.canBeKicked && (
                  <button
                    onClick={() => setRiderToKick(rider)}
                    class="mt-2 text-[10px] text-error hover:bg-error-container/40 px-1 py-0.5 rounded transition-colors flex items-center justify-center gap-0.5 font-bold"
                    title={`Kick ${rider.name} out of convoy`}
                  >
                    <span class="material-symbols-outlined text-[12px]">person_remove</span>
                    <span>Kick Out</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Section 3 & 4 Grid: Split Ledger & Shared Photo Vault */}
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-space-md">
          
          {/* Split Ledger Panel (7 Cols) */}
          <div class="lg:col-span-7 bg-surface-container-lowest rounded-xl p-6 md:p-space-lg shadow-sm flex flex-col justify-between border border-outline-variant/20">
            <div>
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm pb-space-md">
                <div>
                  <div class="flex items-center gap-space-xs">
                    <span class="material-symbols-outlined text-primary text-[20px]">payments</span>
                    <h3 class="font-headline-md text-headline-md font-bold text-on-surface">
                      Expedition Ledger
                    </h3>
                  </div>
                  <p class="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                    Equalized trip expense splits with auto-settlement
                  </p>
                </div>
                <button
                  onClick={() => setIsAddBillOpen(true)}
                  class="px-space-md py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md flex items-center gap-1.5 transition-all shadow-xs active:scale-95"
                >
                  <span class="material-symbols-outlined text-[18px]">add_circle</span>
                  <span>Add New Bill</span>
                </button>
              </div>

              {/* Aggregate Metric Cards */}
              <div class="grid grid-cols-3 gap-space-sm my-space-md">
                <div class="p-space-md rounded-lg bg-surface-container-low">
                  <span class="font-label-sm text-label-sm text-on-surface-variant block">Total Group Spent</span>
                  <span class="font-headline-md text-headline-md font-bold text-on-surface mt-1">
                    ${ledgerMetrics.totalSpent.toFixed(2)}
                  </span>
                  <span class="font-mono-data text-[11px] text-on-surface-variant">
                    Across {expenses.length} receipts
                  </span>
                </div>
                <div class="p-space-md rounded-lg bg-surface-container-low">
                  <span class="font-label-sm text-label-sm text-on-surface-variant block">
                    Your Share (1/{ridersCount})
                  </span>
                  <span class="font-headline-md text-headline-md font-bold text-on-surface mt-1">
                    ${(ledgerMetrics.totalSpent / ridersCount).toFixed(2)}
                  </span>
                  <span class="font-mono-data text-[11px] text-on-surface-variant">Allocated liability</span>
                </div>
                <div class="p-space-md rounded-lg bg-surface-container-low">
                  <span class="font-label-sm text-label-sm text-on-surface-variant block">Your Net Position</span>
                  <span class="font-headline-md text-headline-md font-bold text-primary mt-1">
                    +${ledgerMetrics.netPosition.toFixed(2)}
                  </span>
                  <span class="font-mono-data text-[11px] text-primary font-semibold">To receive back</span>
                </div>
              </div>

              {/* Pending Settlement Recommendation Box */}
              <div class="p-space-md rounded-lg bg-primary-fixed/30 flex items-center justify-between gap-space-sm mb-space-md border border-primary/20">
                <div class="flex items-center gap-space-sm">
                  <div class="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-label-sm">
                    D
                  </div>
                  <div>
                    <span class="font-label-md text-label-md font-semibold text-on-surface block">
                      Dave Miller owes you $45.00
                    </span>
                    <span class="font-body-sm text-body-sm text-on-surface-variant">
                      For Day 2 Yosemite Cabins differential
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => settleBalance('settle-1')}
                  class="px-space-md py-1.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md transition-all shadow-xs active:scale-95"
                >
                  Settle Up
                </button>
              </div>

              {/* Ledger Table */}
              <div class="space-y-space-xs">
                {expenses.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    class="flex items-center justify-between p-space-sm rounded-lg hover:bg-surface-container-low transition-colors"
                  >
                    <div class="flex items-center gap-space-md">
                      <div class="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary">
                        <span class="material-symbols-outlined text-[20px]">{item.icon || 'receipt'}</span>
                      </div>
                      <div>
                        <h4 class="font-label-md text-label-md font-bold text-on-surface">{item.title}</h4>
                        <div class="flex items-center gap-2 font-body-sm text-body-sm text-on-surface-variant">
                          <span>Paid by {item.paidBy}</span>
                          <span>•</span>
                          <span class="font-mono-data text-label-sm">Split {item.splitCount} ways</span>
                          <span>•</span>
                          <span>{item.date}</span>
                        </div>
                      </div>
                    </div>
                    <div class="text-right">
                      <span class="font-headline-sm text-label-md font-bold text-on-surface font-mono-data">
                        ${item.amount.toFixed(2)}
                      </span>
                      <span class="block font-mono-data text-label-sm text-on-surface-variant">
                        Your part: ${item.yourShare.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div class="pt-space-md border-t border-outline-variant/30 flex items-center justify-between text-on-surface-variant font-label-sm text-label-sm mt-4">
              <span>All transactions sync to MongoDB &amp; offline vault</span>
              <button
                onClick={exportCSV}
                class="text-primary hover:underline font-semibold flex items-center gap-1"
              >
                <span>Export CSV Ledger</span>
                <span class="material-symbols-outlined text-[14px]">download</span>
              </button>
            </div>
          </div>

          {/* Shared Photo Vault Panel (5 Cols) */}
          <div class="lg:col-span-5 bg-surface-container-lowest rounded-xl p-6 md:p-space-lg shadow-sm flex flex-col justify-between border border-outline-variant/20">
            <div>
              <div class="flex items-center justify-between pb-space-md">
                <div>
                  <div class="flex items-center gap-space-xs">
                    <span class="material-symbols-outlined text-primary text-[20px]">photo_library</span>
                    <h3 class="font-headline-md text-headline-md font-bold text-on-surface">Shared Photo Vault</h3>
                  </div>
                  <p class="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                    {photos.length} photos uploaded by {ridersCount} riders
                  </p>
                </div>
                <span class="px-2.5 py-1 rounded bg-surface-container font-mono-data text-label-sm font-semibold text-on-surface">
                  Cloudinary Active
                </span>
              </div>

              {/* Photo Mosaic Grid */}
              <div class="grid grid-cols-2 gap-space-sm">
                {photos.slice(0, 4).map((photo, i) => (
                  <div
                    key={photo.id || i}
                    onClick={() => setSelectedPhoto(photo)}
                    class="group relative rounded-xl overflow-hidden h-36 bg-surface-container shadow-xs cursor-pointer active:scale-98 transition-transform"
                  >
                    <img
                      src={photo.url}
                      alt={photo.location}
                      class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-90 p-2.5 flex flex-col justify-end text-white">
                      <span class="font-label-sm text-label-sm font-bold leading-tight">{photo.author}</span>
                      <span class="font-mono-data text-[11px] opacity-80">{photo.location}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div class="pt-space-md border-t border-outline-variant/30 flex items-center justify-between text-on-surface-variant font-label-sm text-label-sm mt-4">
              <span>Synced over Starlink uplink via Cloudinary</span>
              <a
                href={photos[0]?.url || '#'}
                download="wayfarer_photos.jpg"
                class="text-primary hover:underline font-semibold flex items-center gap-1"
              >
                <span>Download Gallery</span>
                <span class="material-symbols-outlined text-[14px]">archive</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
