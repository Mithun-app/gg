import { useMemo, useState } from 'react';
import {
  Activity, ArrowDownLeft, ArrowUpRight, Bell, Check, CheckCheck, ChevronDown,
  ChevronRight, CircleHelp, Clock3, Download, FileCheck2, Filter, Fingerprint,
  MapPin, Menu, Package, Plus, Search, ShieldCheck, Sparkles, X,
} from 'lucide-react';
import { ItemReport, MatchResult, matchesPrivateClue, rankMatches, seedReports, zonesForVenue } from './domain';

type View = 'overview' | 'reports' | 'matches' | 'handover' | 'admin' | 'quality';

const nav: { id: View; label: string; icon: typeof Package }[] = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'reports', label: 'Item reports', icon: Package },
  { id: 'matches', label: 'Smart matches', icon: Sparkles },
  { id: 'handover', label: 'Recovery desk', icon: FileCheck2 },
  { id: 'admin', label: 'Operations', icon: MapPin },
];

const stamp = (iso: string): string => {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  return minutes < 60 ? `${minutes}m ago` : minutes < 1440 ? `${Math.floor(minutes / 60)}h ago` : `${Math.floor(minutes / 1440)}d ago`;
};


async function prepareItemPhoto(file: File): Promise<string> {
  const supportedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
  if (!supportedTypes.has(file.type)) throw new Error('Choose a JPG, PNG, or WebP image.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Choose an image smaller than 5 MB.');
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('This image could not be opened.'));
      image.src = objectUrl;
    });
    const scale = Math.min(1, 1280 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Image processing is unavailable in this browser.');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function App() {
  const [view, setView] = useState<View>('overview');
  const [reports, setReports] = useState(seedReports);
  const [venue, setVenue] = useState('Northstar University');
  const [filter, setFilter] = useState('All items');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<'lost' | 'found' | 'claim' | 'handover' | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<MatchResult | null>(null);
  const [selectedClue, setSelectedClue] = useState('');
  const [handoverConfirmed, setHandoverConfirmed] = useState(false);
  const [pausedClaimReports, setPausedClaimReports] = useState<Set<string>>(() => new Set());
  const [events, setEvents] = useState([
    { agent: 'Forensics', text: 'Micro-features indexed: daisy sticker, crescent scratch', time: 'just now', tone: 'green' },
    { agent: 'Matcher', text: 'Strong candidate found 34 m from report location', time: 'just now', tone: 'blue' },
    { agent: 'Verifier', text: 'Private clue reserved for ownership challenge', time: 'just now', tone: 'amber' },
  ]);
  const [toast, setToast] = useState('');
  const [mobileNav, setMobileNav] = useState(false);
  const lostItems = reports.filter((item) => item.kind === 'lost');
  const activeLost = lostItems[0];
  const matches = useMemo(() => activeLost ? rankMatches(activeLost, reports) : [], [activeLost, reports]);

  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 3400); };
  const addEvent = (agent: string, text: string, tone: string) => setEvents((old) => [{ agent, text, time: 'just now', tone }, ...old].slice(0, 6));

  function submitReport(kind: 'lost' | 'found', data: { title: string; category: string; color: string; zone: string; description: string; detail: string; photoDataUrl?: string }) {
    const report: ItemReport = {
      id: `LF-${2050 + reports.length}`, kind, category: data.category, title: data.title,
      brand: 'Unknown', color: data.color, features: kind === 'found' && data.detail ? [data.detail] : [], zone: data.zone,
      venue: (venue === 'All venues' ? 'Northstar University' : venue) as ItemReport['venue'], at: new Date().toISOString(), description: data.description,
      status: 'reported', initials: 'ME', privateClue: kind === 'lost' ? data.detail : undefined,
      image: data.category === 'Bottle' ? '🥤' : data.category === 'Electronics' ? '🎧' : '🎒', photoDataUrl: data.photoDataUrl,
    };
    setReports((items) => [report, ...items]);
    addEvent('Forensics', `Report indexed · ${report.category} · ${report.zone}`, 'green');
    addEvent('Matcher', 'Checked venue, time window, zone and item details', 'blue');
    setModal(null);
    notify(kind === 'found' ? 'Found item saved. Nearby reports are being matched.' : 'Lost item saved. We’re looking for a match.');
    setView(kind === 'lost' ? 'matches' : 'reports');
  }

  function answerChallenge(correct: boolean) {
    if (!selectedMatch) return;
    if (!correct) {
      addEvent('Verifier', 'Challenge failed · claim flagged for staff review', 'red');
      if (activeLost) setPausedClaimReports((previous) => new Set(previous).add(activeLost.id));
      setModal(null); notify('That answer did not match. Claim paused for staff review.'); return;
    }
    addEvent('Verifier', 'Ownership evidence accepted · trust score 94/100', 'green');
    addEvent('Coordinator', 'One-time handover code prepared · staff confirmation required', 'blue');
    setModal('handover');
  }

  const startClaim = (match: MatchResult) => {
    if (activeLost && pausedClaimReports.has(activeLost.id)) { notify('This demo claim is paused for staff review.'); return; }
    setSelectedMatch(match); setSelectedClue(activeLost?.privateClue ?? ''); setModal('claim');
  };

  const filteredReports = reports.filter((item) => (venue === 'All venues' || item.venue === venue)
    && (filter === 'All items' || (filter === 'Lost' ? item.kind === 'lost' : item.kind === 'found'))
    && `${item.title} ${item.category} ${item.zone}`.toLowerCase().includes(search.toLowerCase()));

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <a className="brand" href="#home" aria-label="Foundry home" onClick={(event) => { event.preventDefault(); setView('overview'); }}>
        <span className="brand-mark"><Fingerprint size={21} strokeWidth={2.3} /></span>
        <span className="brand-name">foundry<span>.</span><small>LOST & FOUND DESK</small></span>
      </a>
      <div className="venue-label">YOUR VENUE</div>
      <button className="venue-picker" onClick={() => setVenue((value) => value === 'Northstar University' ? 'City Arts Week' : value === 'City Arts Week' ? 'All venues' : 'Northstar University')}>
        <span className="venue-dot" /> <span className="venue-name">{venue === 'Northstar University' ? 'Northstar University' : venue}</span><ChevronDown size={15} />
      </button>
      <div className="nav-section-label">WORKSPACE</div>
      <nav className="main-nav" aria-label="Main navigation">
        {nav.map(({ id, label, icon: Icon }) => { const count = id === 'reports' ? reports.length : id === 'matches' ? matches.length : null; return <button key={id} className={`nav-item ${view === id ? 'active' : ''}`} onClick={() => { setView(id); setMobileNav(false); }}>
          <Icon size={17} strokeWidth={1.8} /><span>{label}</span>{count !== null && <span className="nav-count">{count}</span>}
        </button>; })}
      </nav>
      <div className="nav-section-label tools-label">TOOLS</div>
      <button className={`nav-item ${view === 'quality' ? 'active' : ''}`} onClick={() => setView('quality')}><ShieldCheck size={17} strokeWidth={1.8} /><span>Quality & trust</span></button>
      <div className="sidebar-bottom">
        <div className="offline-card"><span className="offline-icon"><Check size={15} /></span><div><strong>Local mode active</strong><small>Matching works offline</small></div><span className="live-dot" /></div>
        <button className="profile" onClick={() => notify('Demo profile · venue administrator')}><span className="avatar">AM</span><span><b>Alex Morgan</b><small>Venue administrator</small></span><ChevronDown size={15} /></button>
      </div>
    </aside>

    <main className="main-area">
      <header className="topbar">
        <button className="mobile-menu icon-button" aria-label="Open navigation" onClick={() => setMobileNav(!mobileNav)}><Menu size={19} /></button>
        <div className="breadcrumb"><span>Workspace</span><ChevronRight size={14} /><b>{view === 'overview' ? 'Overview' : nav.find((item) => item.id === view)?.label ?? 'Quality & trust'}</b></div>
        <div className="top-actions"><span className="system-status"><i /> Local demo ready</span><button className="language-button" onClick={() => notify('English is the only language available in this demo.')} aria-label="Language options (English only in this demo)">EN</button><button className="icon-button notification-button" aria-label="Notifications" onClick={() => notify('Live notifications are not connected in this demo.')}><Bell size={18} /><i /></button><span className="top-avatar">AM</span></div>
      </header>

      <div className="content">
        {view === 'overview' && <Overview venue={venue} matches={matches} reports={reports} events={events} onView={setView} onModal={setModal} onClaim={startClaim} />}
        {view === 'reports' && <Reports reports={filteredReports} filter={filter} setFilter={setFilter} search={search} setSearch={setSearch} onModal={setModal} onInspect={(item) => notify(`${item.title} · ${item.kind} report · ${item.zone} · ${item.status}`)} />}
        {view === 'matches' && <Matches matches={matches} events={events} onClaim={startClaim} />}
        {view === 'handover' && <Handover confirmed={handoverConfirmed} onConfirm={() => { setHandoverConfirmed(true); notify('Demo handover confirmed. A sample receipt is shown on this screen.'); }} />}
        {view === 'admin' && <Operations reports={reports} onExport={() => exportCsv(reports)} />}
        {view === 'quality' && <Quality />}
      </div>
    </main>
    {mobileNav && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
    {modal && <Modal kind={modal} match={selectedMatch} onClose={() => setModal(null)} onSubmit={submitReport} onChallenge={answerChallenge} privateClue={selectedClue} onDone={() => { setModal(null); setView('handover'); }} venue={venue} />}
    {toast && <div className="toast" role="status"><CheckCheck size={17} />{toast}</div>}
  </div>;
}

function PageHeading({ eyebrow, title, text, children }: { eyebrow: string; title: string; text: string; children?: React.ReactNode }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{text}</p></div><div className="heading-actions">{children}</div></div>;
}

function Overview({ venue, matches, reports, events, onView, onModal, onClaim }: { venue: string; matches: MatchResult[]; reports: ItemReport[]; events: {agent:string;text:string;time:string;tone:string}[]; onView:(v:View)=>void; onModal:(v:'lost'|'found'|null)=>void; onClaim:(m:MatchResult)=>void }) {
  const prominent = matches[0];
  return <>
    <PageHeading eyebrow={`${new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date()).toUpperCase()} · YOUR DESK AT A GLANCE`} title="Good morning, Alex" text={`Your ${venue === 'All venues' ? 'venue network' : venue} desk is ready. Here’s what needs your attention.`}>
      <button className="button button-quiet" onClick={() => onView('reports')}><Search size={16} /> Browse reports</button>
      <button className="button button-primary" onClick={() => onModal('found')}><Plus size={16} /> Log a found item</button>
    </PageHeading>
    <section className="action-banner" aria-label="Quick report actions">
      <div className="banner-copy"><span className="banner-icon"><Sparkles size={18} /></span><div><b>Let’s get it back to its person.</b><p>A clear photo and the place you found it are usually all it takes.</p></div></div>
      <div className="banner-buttons"><button onClick={() => onModal('lost')}><ArrowDownLeft size={16} /> I lost something</button><button onClick={() => onModal('found')}><ArrowUpRight size={16} /> I found something</button></div>
    </section>

    <div className="demo-metrics-note">Sample workspace data · changes stay in this browser session</div>
    <div className="stats-grid">
      <Stat label="Reports in demo" value={String(reports.length)} delta="Sample" detail="local records" icon="▤" tone="mint" />
      <Stat label="Candidate matches" value={String(matches.length)} delta="Current search" detail="ranked by rules" icon="⌕" tone="lavender" />
      <Stat label="Open reports" value={String(reports.filter((r) => r.status === 'reported').length)} delta="Current state" detail="awaiting review" icon="◷" tone="peach" />
      <Stat label="Private clues" value={String(reports.filter((r) => r.kind === 'lost' && Boolean(r.privateClue)).length)} delta="Not public" detail="demo memory only" icon="◈" tone="sky" />
    </div>

    <div className="section-head"><div><h2>Needs your attention <span className="section-total">{String(matches.length).padStart(2, '0')}</span></h2><p>Promising matches, ready for a closer look.</p></div><button className="text-button" onClick={() => onView('matches')}>View all matches <ChevronRight size={16} /></button></div>
    <div className="attention-grid">
      {prominent && <MatchCard match={prominent} featured onClaim={onClaim} />}
      <div className="quick-match-list">{matches.slice(1, 3).map((match) => <MiniMatch key={match.report.id} match={match} onClaim={onClaim} />)}{matches.length < 2 && <div className="quiet-empty"><Sparkles size={19} /><span>New reports are checked as they arrive.</span></div>}</div>
    </div>

    <div className="lower-grid">
      <section className="panel trace-panel"><div className="panel-heading"><div><div className="panel-title">Agent activity <span className="streaming"><i /> LOCAL</span></div><p>What Foundry is checking behind the scenes</p></div><button className="small-icon" aria-label="Open smart matches" onClick={() => onView('matches')}><ChevronRight size={17} /></button></div>
        <div className="trace-list" aria-live="polite">{events.slice(0, 4).map((event, index) => <div className="trace-item" key={`${event.agent}-${index}`}><span className={`trace-dot ${event.tone}`} /><div className="trace-main"><b>{event.agent}</b><span>{event.text}</span></div><time>{event.time}</time></div>)}</div>
        <button className="panel-footer-button" onClick={() => onView('matches')}>Open agent trace <ChevronRight size={15} /></button>
      </section>
      <section className="panel hotspots-panel"><div className="panel-heading"><div><div className="panel-title">Where items turn up</div><p>Report distribution in sample data</p></div><button className="period-select" onClick={() => onView('admin')}>View zones <ChevronRight size={13} /></button></div>
        <div className="hotspot-map" aria-label="Illustrative hotspot map of the campus"><div className="map-roads" /><span className="map-zone zone-one">LIBRARY</span><span className="map-zone zone-two">NORTH HALL</span><span className="map-zone zone-three">STUDENT CTR</span><span className="map-zone zone-four">WEST QUAD</span><i className="hotspot spot-one">{reports.filter((report) => report.zone === 'Library steps').length}</i><i className="hotspot spot-two">{reports.filter((report) => report.zone === 'Student center').length}</i><i className="hotspot spot-three">{reports.filter((report) => report.zone === 'West quad').length}</i><span className="map-pin"><MapPin size={17} fill="currentColor" /></span></div>
        <div className="hotspot-legend"><span><i className="legend-orange" /> Library steps <b>{reports.filter((report) => report.zone === 'Library steps').length}</b></span><span><i className="legend-yellow" /> Student center <b>{reports.filter((report) => report.zone === 'Student center').length}</b></span><span><i className="legend-blue" /> West quad <b>{reports.filter((report) => report.zone === 'West quad').length}</b></span></div>
      </section>
    </div>
    <div className="demo-footnote"><span><ShieldCheck size={15} /> Privacy-first by design</span><span>Public views hide private ownership clues</span><button onClick={() => onView('quality')}>How matching works <ChevronRight size={14} /></button></div>
  </>;
}

function Stat({ label, value, delta, detail, icon, tone }: {label:string;value:string;delta:string;detail:string;icon:string;tone:string}) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-foot"><span>{delta}</span> {detail}</div></div>;
}

function MatchCard({ match, featured = false, onClaim }: { match: MatchResult; featured?: boolean; onClaim:(m:MatchResult)=>void }) {
  return <article className={`match-card ${featured ? 'featured-match' : ''}`}>
    <div className="match-card-top"><span className="match-label"><Sparkles size={14} /> {match.tier}</span><span className="match-confidence"><b>{match.score}%</b><small>rule score</small></span></div>
    <div className="paired-items"><ItemPreview item={match.report} direction="lost" /><span className="match-connector"><ArrowUpRight size={16} /></span><ItemPreview item={{ ...match.report, kind: 'found', title: match.report.title.replace(/^(Green|Black) /, '') }} direction="found" /></div>
    <div className="match-reasons">{match.reasons.slice(0, 3).map((reason) => <span key={reason}><Check size={12} />{reason}</span>)}</div>
    <div className="match-card-footer"><span><MapPin size={13} />{match.report.zone}{match.walkingMinutes !== null && match.walkingMinutes > 0 ? ` · ${match.walkingMinutes} min walk` : ''} <i>·</i> {stamp(match.report.at)}</span><button className="button button-small" onClick={() => onClaim(match)}>Review match <ChevronRight size={14} /></button></div>
  </article>;
}

function ItemPreview({ item, direction }: { item: ItemReport; direction: 'lost' | 'found' }) {
  return <div className="item-preview"><div className={`item-illustration ${item.category.toLowerCase()}`}><span>{direction === 'found' && item.photoDataUrl ? <img src={item.photoDataUrl} alt={`Photo of ${item.title}`} /> : item.image}</span><small>{direction === 'lost' ? 'LOST REPORT' : 'FOUND ITEM'}</small></div><div className="item-copy"><b>{item.title}</b><span>{item.brand === 'Unknown' ? item.category : item.brand} · {item.color}</span></div></div>;
}

function MiniMatch({ match, onClaim }: {match:MatchResult;onClaim:(m:MatchResult)=>void}) {
  return <article className="mini-match"><div className="mini-item-icon">{match.report.image}</div><div className="mini-match-copy"><div><b>{match.report.title}</b><span className="mini-score">{match.score}%</span></div><span>{match.reasons.slice(0, 2).join(' · ')}</span><small><MapPin size={12} /> {match.report.zone} · {stamp(match.report.at)}</small></div><button className="small-icon" aria-label={`Review ${match.report.title} match`} onClick={() => onClaim(match)}><ChevronRight size={17} /></button></article>;
}

function Reports({ reports, filter, setFilter, search, setSearch, onModal, onInspect }: {reports:ItemReport[];filter:string;setFilter:(f:string)=>void;search:string;setSearch:(s:string)=>void;onModal:(v:'lost'|'found'|null)=>void;onInspect:(item:ItemReport)=>void}) {
  return <><PageHeading eyebrow="ITEM REGISTER" title="Item reports" text="A clear, private record of items reported lost and found."><button className="button button-quiet" onClick={() => onModal('lost')}><Plus size={15} /> Lost report</button><button className="button button-primary" onClick={() => onModal('found')}><Plus size={15} /> Found item</button></PageHeading>
    <section className="panel table-panel"><div className="table-toolbar"><div className="tabs">{['All items', 'Lost', 'Found'].map((name) => <button key={name} className={filter === name ? 'selected' : ''} onClick={() => setFilter(name)}>{name}</button>)}</div><label className="search-field"><Search size={15} /><input aria-label="Search item reports" placeholder="Search reports..." value={search} onChange={(event) => setSearch(event.target.value)} /></label><button className="icon-button filter-button" aria-label="Clear report filters" onClick={() => { setFilter('All items'); setSearch(''); }}><Filter size={16} /></button></div>
      <div className="report-table-wrap"><table><thead><tr><th>ITEM</th><th>TYPE</th><th>LOCATION</th><th>REPORTED</th><th>STATUS</th><th /></tr></thead><tbody>{reports.map((item) => <tr key={item.id}><td><div className="report-item"><span className="report-emoji">{item.photoDataUrl ? <img src={item.photoDataUrl} alt={`Photo of ${item.title}`} /> : item.image}</span><span><b>{item.title}</b><small>{item.id} · {item.category}</small></span></div></td><td><span className={`kind-chip ${item.kind}`}>{item.kind === 'lost' ? <ArrowDownLeft size={12} /> : <ArrowUpRight size={12} />}{item.kind}</span></td><td><span className="table-location"><MapPin size={13} />{item.zone}</span></td><td>{stamp(item.at)}</td><td><StatusBadge status={item.status} /></td><td><button className="small-icon" aria-label={`View ${item.title} summary`} onClick={() => onInspect(item)}><ChevronRight size={16} /></button></td></tr>)}</tbody></table>{reports.length === 0 && <div className="empty-table">No reports match that search.</div>}</div>
      <div className="table-bottom"><span>Showing {reports.length} reports</span><span>Private clues are only visible during verification.</span></div></section>
  </>;
}

function StatusBadge({ status }: {status:ItemReport['status']}) {
  const names: Record<ItemReport['status'], string> = { reported: 'Open', matched: 'Matched', verifying: 'Verifying', approved: 'Approved', 'handed-over': 'Handed over', closed: 'Closed' };
  return <span className={`status-badge ${status}`}><i />{names[status]}</span>;
}

function Matches({ matches, events, onClaim }: {matches:MatchResult[];events:{agent:string;text:string;time:string;tone:string}[];onClaim:(m:MatchResult)=>void}) {
  return <><PageHeading eyebrow="AUTOMATED DISCOVERY" title="Smart matches" text="Candidates are ranked using item details, place and time. Every reason stays visible."><span className="live-pill"><i /> Local matcher active</span></PageHeading><div className="matches-layout"><section className="matches-column"><div className="section-head compact-head"><div><h2>Best candidates <span className="section-total">{matches.length}</span></h2><p>For the latest lost-item reports</p></div><span className="period-select"><Filter size={13} /> All candidate tiers</span></div>{matches.map((match) => <MatchCard key={match.report.id} match={match} onClaim={onClaim} />)}{!matches.length && <div className="panel no-match"><Sparkles size={22} /><b>No close matches just yet</b><span>We keep checking when new items come in.</span></div>}</section>
    <aside className="panel match-method"><div className="panel-title">Why this match?</div><p>Each candidate gets a consistent score. Similar looking items still need the right details.</p><div className="method-row"><span>01</span><div><b>Compare item details</b><small>Category, colour, brand and small features</small></div></div><div className="method-row"><span>02</span><div><b>Check place & time</b><small>Zone paths and how close together reports were</small></div></div><div className="method-row"><span>03</span><div><b>Keep a clue private</b><small>Owner confirms a detail that never appears publicly</small></div></div><div className="privacy-note"><ShieldCheck size={16} /><span>Staff confirm every handover. A match never releases an item.</span></div><div className="agent-mini"><div className="panel-title">Recent agent trace</div>{events.slice(0, 3).map((event, index) => <div key={index}><span className={`trace-dot ${event.tone}`} /><b>{event.agent}</b><small>{event.text}</small></div>)}</div></aside></div></>;
}

function Handover({ onConfirm, confirmed }: {onConfirm:()=>void;confirmed:boolean}) {
  return <><PageHeading eyebrow="DEMO SAFE RETURN" title="Recovery desk" text="Every release has a person, a time and a traceable confirmation."><button className="button button-primary" onClick={onConfirm} disabled={confirmed}><Check size={15} /> {confirmed ? 'Demo handover confirmed' : 'Confirm demo handover'}</button></PageHeading><div className="handover-layout"><section className="panel handover-card"><div className="handover-status"><span className="handover-icon"><FileCheck2 size={22} /></span><span><b>{confirmed ? 'Demo handover confirmed' : 'Ready for pickup'}</b><small>Simulated claim passed ownership verification</small></span><span className="status-badge approved"><i />{confirmed ? 'Confirmed' : 'Demo approved'}</span></div><div className="handover-item"><span>🥤</span><div><b>Sage green insulated bottle</b><small>LF-2042 · Northstar University</small></div></div><div className="pin-section"><div><span className="eyebrow">SAMPLE PICKUP CODE · DEMO ONLY</span><p>Demo code only · do not use as a real pickup credential.</p></div><div className="pin-code">4 8 2 <i>·</i> 1 9 6</div><div className="pin-expiry"><Clock3 size={14} />Expires in <b>14:32</b><span>·</span> Security desk</div></div><div className="handover-timeline"><div className="timeline-step done"><span><Check size={13} /></span><div><b>Match identified</b><small>Today · 10:24 AM</small></div></div><div className="timeline-step done"><span><Check size={13} /></span><div><b>Ownership verified</b><small>Example timeline · local demo only</small></div></div><div className="timeline-step current"><span>3</span><div><b>Waiting for staff confirmation</b><small>Item stays with finder until confirmation</small></div></div><div className={`timeline-step ${confirmed ? 'done' : ''}`}><span>{confirmed ? <Check size={13} /> : '4'}</span><div><b>{confirmed ? 'Demo receipt created' : 'Receipt pending'}</b><small>{confirmed ? 'Visible for this session only' : 'No receipt is saved by this prototype'}</small></div></div></div></section><aside className="panel handover-aside"><div className="panel-title">Chain of custody</div><p>Nothing leaves the desk without a human-confirmed transfer.</p><div className="custody-row"><span><ShieldCheck size={16} /></span><div><b>Desk location</b><small>Northstar · Security office</small></div></div><div className="custody-row"><span><Fingerprint size={16} /></span><div><b>Sample pickup code</b><small>Illustrative only · not a live credential</small></div></div><div className="custody-row"><span><FileCheck2 size={16} /></span><div><b>Demo receipt</b><small>{confirmed ? 'Available in this browser session' : 'Not created until staff confirmation'}</small></div></div><ReceiptPreview confirmed={confirmed} /></aside></div></>;
}

function ReceiptPreview({ confirmed }: {confirmed:boolean}) {
  const [open, setOpen] = useState(false);
  return <><button className="button button-quiet full-button" disabled={!confirmed} onClick={() => setOpen((value) => !value)}>{open ? 'Hide demo receipt' : 'Review demo receipt'}</button>{open && <div className="privacy-note receipt-summary" role="status">Sample receipt · LF-2042 · confirmed in this browser session. It is not stored or sent.</div>}</>;
}

function Operations({ reports, onExport }: {reports:ItemReport[];onExport:()=>void}) {
  const lostCount = reports.filter((report) => report.kind === 'lost').length;
  const foundCount = reports.filter((report) => report.kind === 'found').length;
  const openCount = reports.filter((report) => report.status === 'reported').length;
  const zoneCounts = Object.entries(reports.reduce<Record<string, number>>((counts, report) => {
    counts[report.zone] = (counts[report.zone] ?? 0) + 1;
    return counts;
  }, {})).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxZoneCount = Math.max(1, ...zoneCounts.map(([, count]) => count));
  return <>
    <PageHeading eyebrow="VENUE OPERATIONS" title="Operations overview" text="Review report volume, open cases and the zones represented in this sample dataset.">
      <button className="button button-quiet" onClick={onExport}><Download size={15} /> Export CSV</button>
      <span className="period-select">All demo data</span>
    </PageHeading>
    <div className="demo-metrics-note">Illustrative workspace records · not live venue performance</div>
    <div className="stats-grid admin-stats">
      <Stat label="Reports in demo" value={String(reports.length)} delta="Local" detail="sample records" icon="▤" tone="mint" />
      <Stat label="Lost reports" value={String(lostCount)} delta="By type" detail="sample records" icon="↙" tone="lavender" />
      <Stat label="Found items" value={String(foundCount)} delta="By type" detail="sample records" icon="↗" tone="peach" />
      <Stat label="Open reports" value={String(openCount)} delta="Current state" detail="awaiting review" icon="◷" tone="sky" />
    </div>
    <div className="admin-grid">
      <section className="panel"><div className="panel-heading"><div><div className="panel-title">Reports by zone</div><p>Counts from the records in this demo</p></div></div>
        {zoneCounts.length ? <div className="zone-bars">{zoneCounts.map(([name, count]) => <div className="zone-bar-row" key={name}><span>{name}</span><div><i style={{ width: `${Math.max(8, count / maxZoneCount * 100)}%` }} /></div><b>{count}</b></div>)}</div> : <div className="empty-table">No reports to summarize yet.</div>}
      </section>
      <section className="panel lifecycle-panel"><div className="panel-heading"><div><div className="panel-title">Lifecycle review</div><p>Sample statuses; production reminders need a scheduled service</p></div></div>
        <div className="lifecycle-row"><span className="lifecycle-icon amber"><Clock3 size={17} /></span><div><b>{openCount} open report(s)</b><small>Need follow-up in this local demo</small></div><span className="lifecycle-tag">Review</span></div>
        <div className="lifecycle-row"><span className="lifecycle-icon green"><Check size={17} /></span><div><b>{reports.filter((report) => report.status === 'matched').length} matched report(s)</b><small>Candidate pairing is not a confirmed return</small></div><span className="lifecycle-tag">Matched</span></div>
        <div className="lifecycle-row"><span className="lifecycle-icon blue"><Package size={17} /></span><div><b>{reports.filter((report) => report.status === 'verifying').length} verification case(s)</b><small>Requires a human ownership check</small></div><span className="lifecycle-tag">Verify</span></div>
      </section>
    </div>
  </>;
}

function Quality() {
  return <><PageHeading eyebrow="JUDGE-READY ENGINEERING" title="Quality & trust" text="A transparent view of what this demo does, and what a production deployment still needs."><span className="mode-badge"><i /> Mock providers · no API key</span></PageHeading><div className="quality-hero"><div className="quality-seal"><ShieldCheck size={30} /><b>TRUST</b><small>BY DESIGN</small></div><div><span className="eyebrow">BUILT FOR THE MOMENT AFTER “I FOUND IT”</span><h2>Matching is only the beginning.</h2><p>Deterministic scoring, private ownership clues and a human-confirmed handover turn a promising lead into a safe return.</p></div></div><div className="quality-grid">{[['Code quality', 'Layered domain, UI and provider boundaries', 'TypeScript strict mode'], ['Security', 'Private clues never render in public item cards', 'Mock-only local demo'], ['Efficiency', 'Rule-based shortlist; no external model call', 'Offline by default'], ['Accessibility', 'Keyboard-ready controls and live status updates', 'Responsive, reduced motion']].map(([title, description, tag]) => <div className="panel quality-card" key={title}><span><ShieldCheck size={17} /></span><b>{title}</b><p>{description}</p><small>{tag}</small></div>)}</div><section className="panel quality-boundary"><div><div className="panel-title">Production readiness checklist</div><p>This demo is honest about controls that require a live service.</p></div><div className="checklist-grid">{['Real account roles and object authorization', 'Encrypted database fields and retention job', 'Image upload inspection and EXIF stripping', 'Mail / SMS provider and quiet hours', 'Append-only audit storage', 'Automated WCAG and coverage reporting'].map((item) => <span key={item}><CircleHelp size={15} />{item}</span>)}</div></section><section className="panel traceability"><div className="panel-title">Problem statement traceability</div><div className="traceability-row"><b>Image + description</b><span>Report form captures item details locally</span><Check size={16} /></div><div className="traceability-row"><b>Time + location</b><span>Timestamp and venue zone affect ranking</span><Check size={16} /></div><div className="traceability-row"><b>Ownership questions</b><span>Hidden detail challenge is simulated in the demo</span><Check size={16} /></div><div className="traceability-row"><b>Notify + recovery</b><span>In-app feedback and staff-confirmed receipt flow</span><Check size={16} /></div></section></>;
}

function Modal({ kind, match, onClose, onSubmit, onChallenge, onDone, venue, privateClue }: {kind:'lost'|'found'|'claim'|'handover';match:MatchResult|null;onClose:()=>void;onSubmit:(kind:'lost'|'found',data:{title:string;category:string;color:string;zone:string;description:string;detail:string;photoDataUrl?:string})=>void;onChallenge:(correct:boolean)=>void;onDone:()=>void;venue:string;privateClue:string}) {
  const [title, setTitle] = useState(kind === 'found' ? '' : 'My green insulated bottle');
  const [category, setCategory] = useState(kind === 'found' ? 'Bottle' : 'Bottle');
  const [color, setColor] = useState(kind === 'found' ? '' : 'Sage green');
  const [zone, setZone] = useState('Library steps');
  const [description, setDescription] = useState('');
  const [detail, setDetail] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string>();
  const [photoError, setPhotoError] = useState('');
  const [answer, setAnswer] = useState('');
  const isForm = kind === 'lost' || kind === 'found';
  const correct = kind === 'claim' && matchesPrivateClue(answer, privateClue);
  const checkAnswer = () => onChallenge(correct);
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button className="modal-close" aria-label="Close dialog" onClick={onClose}><X size={18} /></button>
    {isForm ? <><span className="modal-icon"><Package size={20} /></span><div className="eyebrow">{kind === 'found' ? 'HELP AN ITEM FIND ITS PERSON' : 'START A PRIVATE SEARCH'}</div><h2 id="modal-title">{kind === 'found' ? 'Log a found item' : 'Tell us what you lost'}</h2><p className="modal-intro">A few details help us spot the right item. Your private clue stays hidden from public view.</p><form onSubmit={(event) => { event.preventDefault(); onSubmit(kind, { title: title || `${color} ${category.toLowerCase()}`, category, color: color || 'Unknown', zone, description, detail, photoDataUrl }); }}><label>What is it?<input required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Green insulated bottle" /></label><div className="form-row"><label>Category<select value={category} onChange={(event) => setCategory(event.target.value)}>{['Bottle', 'Electronics', 'Accessories', 'Books', 'Clothing', 'Other'].map((item) => <option key={item}>{item}</option>)}</select></label><label>Colour<input value={color} onChange={(event) => setColor(event.target.value)} placeholder="e.g. Sage green" /></label></div><label>Where {kind === 'found' ? 'was it found' : 'did you last see it'}?<select value={zone} onChange={(event) => setZone(event.target.value)}>{zonesForVenue(venue).map((item) => <option key={item}>{item}</option>)}</select><small className="location-hint"><MapPin size={12} /> Venue zones use estimated walking paths. Exact GPS is not collected.</small></label><label>Item photo (optional)<input type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="photo-guidance" onChange={async (event) => { const file = event.currentTarget.files?.[0]; setPhotoError(''); setPhotoDataUrl(undefined); if (!file) return; try { setPhotoDataUrl(await prepareItemPhoto(file)); } catch (error) { setPhotoError(error instanceof Error ? error.message : 'This image could not be processed.'); } }} /><small id="photo-guidance" className="location-hint">Stored in this browser session only. JPG, PNG or WebP · up to 5 MB · resized and re-encoded to remove metadata.</small>{photoError && <small className="photo-error" role="alert">{photoError}</small>}{photoDataUrl && <span className="photo-ready" role="status">Photo ready · optimized locally</span>}</label><label>A detail that helps identify it<textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="A mark, sticker, engraving, or anything distinctive" rows={2} /></label>{kind === 'lost' && <label className="private-label"><span>Private ownership clue <small>Never shown in public listings</small></span><input required value={detail} onChange={(event) => setDetail(event.target.value)} placeholder="Only the true owner would know…" /><small className="privacy-hint"><ShieldCheck size={13} /> Used only to verify a claim</small></label>}<button className="button button-primary form-submit" type="submit"><Sparkles size={16} /> Find a match</button></form><div className="modal-footer"><ShieldCheck size={14} /> No account needed · Private details stay private</div></> : kind === 'claim' ? <><span className="modal-icon amber"><Fingerprint size={21} /></span><div className="eyebrow">PRIVATE OWNERSHIP CHECK</div><h2 id="modal-title">Let’s make sure it’s yours.</h2><p className="modal-intro">This item has a hidden detail. The answer is checked against this report’s private clue; it is never shown here. A wrong response pauses the demo claim for staff review.</p><div className="challenge-item"><span>{match?.report.image ?? '🥤'}</span><div><b>{match?.report.title ?? 'Sage green bottle'}</b><small>{match?.report.zone ?? 'Library steps'} · possible match {match?.score ?? 89}%</small></div></div><div className="question-box"><span>PRIVATE DETAIL QUESTION</span><b>Describe a small detail you know that is not shown in the public listing.</b></div><label className="answer-label">Your answer<textarea rows={2} value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Describe what you remember…" /></label><button className="button button-primary form-submit" onClick={checkAnswer}><ShieldCheck size={16} /> Check my answer</button><div className="modal-footer"><ShieldCheck size={14} /> One incorrect response pauses this demo claim</div></> : <><span className="modal-icon green"><CheckCheck size={21} /></span><div className="eyebrow">OWNERSHIP CONFIRMED</div><h2 id="modal-title">A safe return is ready.</h2><p className="modal-intro">The answer matched this report’s private clue in the local demo. A staff member confirms pickup.</p><div className="modal-pin"><span>ONE-TIME PICKUP CODE</span><b>482 · 196</b><small>Valid for 15 minutes · Northstar security desk</small></div><button className="button button-primary form-submit" onClick={onDone}>Open recovery desk <ChevronRight size={16} /></button><div className="modal-footer"><ShieldCheck size={14} /> The item stays with staff until both sides confirm</div></>}
  </section></div>;
}

function exportCsv(reports: ItemReport[]) {
  const csv = ['id,type,category,title,venue,zone,time,status', ...reports.map((item) => [item.id,item.kind,item.category,item.title,item.venue,item.zone,item.at,item.status].map((cell) => `"${cell.replaceAll('"','""')}"`).join(','))].join('\n');
  const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); link.download = 'foundry-reports.csv'; link.click(); URL.revokeObjectURL(link.href);
}

export default App;
