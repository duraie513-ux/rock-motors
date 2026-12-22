import { useEffect, useMemo, useState } from "react";
import { Search, CarFront, Globe2, Gauge, ArrowUpRight, Menu, X, ChevronRight, RefreshCw, Database, Info } from "lucide-react";

const API = "https://vpic.nhtsa.dot.gov/api/vehicles";

const featured = [
  ["Toyota","Supra"],["Toyota","Land Cruiser"],["Toyota","Camry"],["Honda","Civic"],["Honda","Accord"],
  ["Honda","City"],["BMW","M3"],["BMW","M5"],["BMW","3 Series"],["Mercedes-Benz","C-Class"],
  ["Mercedes-Benz","E-Class"],["Mercedes-Benz","AMG GT"],["Audi","RS7"],["Audi","R8"],["Audi","A6"],
  ["Volkswagen","Golf"],["Volkswagen","Virtus"],["Volkswagen","Polo"],["Porsche","911"],["Porsche","Cayenne"],
  ["Nissan","GT-R"],["Nissan","Skyline"],["Nissan","Z"],["Ford","Mustang"],["Ford","F-150"],
  ["Chevrolet","Corvette"],["Chevrolet","Camaro"],["Dodge","Charger"],["Lamborghini","Huracan"],["Lamborghini","Revuelto"],
  ["Ferrari","488"],["Ferrari","296 GTB"],["McLaren","720S"],["McLaren","Artura"],["Hyundai","Creta"],
  ["Hyundai","i20"],["Kia","Seltos"],["Kia","EV6"],["Mahindra","Thar"],["Mahindra","Scorpio"],
  ["Tata","Nexon"],["Tata","Harrier"],["Jeep","Wrangler"],["Land Rover","Defender"],["Volvo","XC90"],
  ["Lexus","LFA"],["Subaru","WRX"],["Mazda","MX-5"],["Mitsubishi","Lancer Evolution"],["Bugatti","Chiron"]
];

const brandFallback = ["Acura","Alfa Romeo","Aston Martin","Audi","Bentley","BMW","Bugatti","BYD","Cadillac","Chevrolet","Chrysler","Citroen","Dacia","Dodge","Ferrari","Fiat","Ford","Genesis","GMC","Honda","Hyundai","Infiniti","Isuzu","Jaguar","Jeep","Kia","Koenigsegg","Lamborghini","Land Rover","Lexus","Lotus","Maserati","Mazda","McLaren","Mercedes-Benz","MG","Mini","Mitsubishi","Nissan","Pagani","Peugeot","Porsche","Ram","Renault","Rolls-Royce","Skoda","Subaru","Suzuki","Tata","Tesla","Toyota","Volkswagen","Volvo"];


function VehicleImage({ brand, model }) {
  const [imageUrl, setImageUrl] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const search = encodeURIComponent(`"${brand} ${model}" car`);
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${search}&gsrnamespace=6&gsrlimit=1&prop=imageinfo&iiprop=url&iiurlwidth=700&format=json&origin=*`;
    fetch(url)
      .then(r => {
        if (!r.ok) throw new Error("Image search failed");
        return r.json();
      })
      .then(data => {
        const pages = Object.values(data?.query?.pages || {});
        const image = pages[0]?.imageinfo?.[0]?.thumburl || pages[0]?.imageinfo?.[0]?.url;
        if (!cancelled && image) setImageUrl(image);
        else if (!cancelled) setFailed(true);
      })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [brand, model]);

  if (imageUrl) {
    return <img className="vehicle-photo" src={imageUrl} alt={`${brand} ${model}`} loading="lazy"
      onError={() => { setImageUrl(""); setFailed(true); }} />;
  }
  return <div className="vehicle-photo-placeholder">
    {failed ? <VehicleImage brand={brand} model={model}/> : <span className="photo-loading">LOADING PHOTO</span>}
  </div>;
}

function App() {
  const [page, setPage] = useState("home");
  const [query, setQuery] = useState("");
  const [makes, setMakes] = useState([]);
  const [makeSearch, setMakeSearch] = useState("");
  const [selectedMake, setSelectedMake] = useState("");
  const [models, setModels] = useState([]);
  const [loadingMakes, setLoadingMakes] = useState(true);
  const [loadingModels, setLoadingModels] = useState(false);
  const [error, setError] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeModel, setActiveModel] = useState("");

  async function loadMakes() {
    setLoadingMakes(true);
    setError("");
    try {
      const res = await fetch(`${API}/GetMakesForVehicleType/car?format=json`);
      if (!res.ok) throw new Error("API response error");
      const data = await res.json();
      const list = (data.Results || []).map(x => x.MakeName).filter(Boolean);
      setMakes([...new Set(list)].sort((a,b) => a.localeCompare(b)));
    } catch {
      setError("Live database ippo connect aagala. Internet check pannitu Retry press pannunga.");
      setMakes(brandFallback);
    } finally {
      setLoadingMakes(false);
    }
  }

  async function chooseMake(make) {
    setSelectedMake(make);
    setModels([]);
    setLoadingModels(true);
    setError("");
    try {
      const res = await fetch(`${API}/GetModelsForMake/${encodeURIComponent(make)}?format=json`);
      if (!res.ok) throw new Error("API response error");
      const data = await res.json();
      const list = (data.Results || []).map(x => x.Model_Name).filter(Boolean);
      setModels([...new Set(list)].sort((a,b) => a.localeCompare(b)));
    } catch {
      setError(`${make} models load aagala. Konjam neram kazhichu try pannunga.`);
    } finally {
      setLoadingModels(false);
    }
  }

  useEffect(() => { loadMakes(); }, []);

  const visibleFeatured = useMemo(() => featured.filter(([brand, model]) =>
    `${brand} ${model}`.toLowerCase().includes(query.toLowerCase())
  ), [query]);

  const visibleMakes = useMemo(() => makes.filter(m => m.toLowerCase().includes(makeSearch.toLowerCase())), [makes, makeSearch]);

  function navigate(next) { setPage(next); setMobileOpen(false); setQuery(""); setActiveModel(""); }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => navigate("home")} aria-label="Rock Motors home">
          <span className="brand-mark">R</span><span>ROCK<span className="brand-light"> MOTORS</span><small>THE AUTOMOTIVE ARCHIVE</small></span>
        </button>
        <nav className={mobileOpen ? "nav nav-open" : "nav"}>
          <button className={page==="home"?"active":""} onClick={()=>navigate("home")}>Home</button>
          <button className={page==="cars"?"active":""} onClick={()=>navigate("cars")}>Explore Cars</button>
          <button className={page==="makers"?"active":""} onClick={()=>navigate("makers")}>Manufacturers</button>
          <button className={page==="about"?"active":""} onClick={()=>navigate("about")}>About</button>
        </nav>
        <button className="menu-btn" onClick={()=>setMobileOpen(!mobileOpen)} aria-label="Toggle menu">{mobileOpen?<X/>:<Menu/>}</button>
      </header>

      {page === "home" && <>
        <main>
          <section className="hero">
            <div className="hero-glow"></div>
            <div className="hero-content">
              <div className="eyebrow"><span className="live-dot"></span> GLOBAL AUTOMOTIVE DATABASE</div>
              <h1>THE WORLD<br/>OF <em>MOTORS.</em></h1>
              <p>Explore legendary machines, discover manufacturers and dive into the ever-growing world of automobiles.</p>
              <div className="hero-actions">
                <button className="primary-btn" onClick={()=>navigate("cars")}>Explore vehicles <ArrowUpRight size={17}/></button>
                <button className="text-btn" onClick={()=>navigate("makers")}>Browse manufacturers <ChevronRight size={16}/></button>
              </div>
              <div className="hero-stats">
                <div><strong>{makes.length ? `${makes.length}+` : "50+"}</strong><span>LIVE MAKERS*</span></div>
                <div><strong>50+</strong><span>FEATURED CARS</span></div>
                <div><strong>FREE</strong><span>DATA ACCESS</span></div>
              </div>
              <p className="tiny-note">*Manufacturer count depends on the free public data source.</p>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="orbit orbit-one"></div><div className="orbit orbit-two"></div>
              <div className="hero-car"><CarFront size={180} strokeWidth={0.7}/></div>
              <div className="art-label">ENGINEERED TO MOVE <span>RM / 001</span></div>
            </div>
            <div className="hero-index">01 <span>/</span> 04</div>
          </section>

          <section className="section featured-section">
            <div className="section-heading">
              <div><div className="eyebrow">CURATED COLLECTION</div><h2>FEATURED <em>MACHINES</em></h2></div>
              <button className="outline-btn" onClick={()=>navigate("cars")}>View all cars <ArrowUpRight size={16}/></button>
            </div>
            <div className="search-wrap"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search featured cars or brands..." /></div>
            <div className="car-grid">
              {visibleFeatured.map(([brand, model], i)=><button className="car-card" key={`${brand}-${model}`} onClick={()=>{setActiveModel(`${brand} ${model}`);setPage("cars");}}>
                <div className="car-visual"><span className="car-number">{String(i+1).padStart(2,"0")}</span><VehicleImage brand={brand} model={model}/><span className="visual-tag">ROCK / MOTORS</span></div>
                <div className="car-info"><div><span>{brand}</span><h3>{model}</h3></div><ArrowUpRight size={18}/></div>
              </button>)}
            </div>
            {visibleFeatured.length===0 && <div className="empty">No featured cars match your search.</div>}
          </section>
          <section className="data-banner">
            <div className="data-icon"><Database size={27}/></div><div><div className="eyebrow">LIVE PUBLIC DATA</div><h2>DISCOVER MORE THAN THE COLLECTION.</h2><p>Browse manufacturer and model names from a free public automotive database.</p></div>
            <button className="primary-btn" onClick={()=>navigate("makers")}>Open live database <ArrowUpRight size={17}/></button>
          </section>
        </main>
      </>}

      {page === "cars" && <main className="page-main">
        <div className="page-intro"><div className="eyebrow">THE GARAGE / 01</div><h1>EXPLORE <em>CARS.</em></h1><p>Start with our featured collection, or browse live models by manufacturer.</p></div>
        <div className="search-wrap large"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search brand or model..." /></div>
        {activeModel && <div className="selected-note"><span>Selected vehicle</span><strong>{activeModel}</strong><button onClick={()=>setActiveModel("")}>Clear</button></div>}
        <div className="car-grid">
          {visibleFeatured.map(([brand, model], i)=><button className="car-card" key={`${brand}-${model}`} onClick={()=>setActiveModel(`${brand} ${model}`)}>
            <div className="car-visual"><span className="car-number">{String(i+1).padStart(2,"0")}</span><VehicleImage brand={brand} model={model}/><span className="visual-tag">ROCK / MOTORS</span></div>
            <div className="car-info"><div><span>{brand}</span><h3>{model}</h3></div><ArrowUpRight size={18}/></div>
          </button>)}
        </div>
        <div className="inline-cta"><div><h3>Looking for another model?</h3><p>Choose a manufacturer to load its available model names from the live database.</p></div><button className="primary-btn" onClick={()=>navigate("makers")}>Browse manufacturers <ArrowUpRight size={16}/></button></div>
      </main>}

      {page === "makers" && <main className="page-main">
        <div className="page-intro"><div className="eyebrow">LIVE DATABASE / 02</div><h1>THE <em>MAKERS.</em></h1><p>Search manufacturers, select one, and load the model names available in the public database.</p></div>
        <div className="database-status"><span className={loadingMakes?"pulse-dot":"live-dot"}></span><span>{loadingMakes?"Connecting to free public database...":`Database ready · ${makes.length} manufacturers loaded`}</span><button onClick={loadMakes} disabled={loadingMakes}><RefreshCw size={15}/> Refresh</button></div>
        {error && <div className="error-note"><Info size={17}/>{error}</div>}
        <div className="database-layout">
          <section className="maker-panel">
            <div className="panel-head"><h2>MANUFACTURERS</h2><span>{visibleMakes.length}</span></div>
            <div className="search-wrap"><Search size={17}/><input value={makeSearch} onChange={e=>setMakeSearch(e.target.value)} placeholder="Find a manufacturer..." /></div>
            <div className="maker-list">
              {visibleMakes.map((make,i)=><button key={make} className={selectedMake===make?"maker-row selected":"maker-row"} onClick={()=>chooseMake(make)}><span className="maker-index">{String(i+1).padStart(2,"0")}</span><strong>{make}</strong><ChevronRight size={17}/></button>)}
              {!loadingMakes && visibleMakes.length===0 && <div className="empty">No manufacturer found.</div>}
              {loadingMakes && <div className="loading-block">Loading manufacturers...</div>}
            </div>
          </section>
          <section className="models-panel">
            <div className="panel-head"><div><div className="eyebrow">MODEL DIRECTORY</div><h2>{selectedMake || "SELECT A MAKER"}</h2></div>{selectedMake && <span>{models.length} MODELS</span>}</div>
            {!selectedMake && <div className="model-empty"><Globe2 size={44}/><h3>Choose a manufacturer</h3><p>Available model names will appear here.</p></div>}
            {loadingModels && <div className="loading-block">Loading {selectedMake} models...</div>}
            {!loadingModels && selectedMake && models.length>0 && <div className="model-grid">{models.map((model,i)=><button key={model} className="model-item" onClick={()=>setActiveModel(`${selectedMake} ${model}`)}><span>{String(i+1).padStart(3,"0")}</span><strong>{model}</strong><ArrowUpRight size={15}/></button>)}</div>}
            {!loadingModels && selectedMake && models.length===0 && !error && <div className="model-empty"><Info size={35}/><h3>No models returned</h3><p>This public source may not contain model data for this manufacturer.</p></div>}
            {activeModel && <div className="selected-note"><span>Selected</span><strong>{activeModel}</strong><button onClick={()=>setActiveModel("")}>Clear</button></div>}
          </section>
        </div>
        <div className="source-note"><Info size={16}/><p><strong>About this data:</strong> This is a free NHTSA public API. Its coverage is mainly based on data submitted for the US market. It does not contain every car sold worldwide, complete specifications, all generations, or photos. The featured collection is a separate curated list.</p></div>
      </main>}

      {page === "about" && <main className="page-main about-page">
        <div className="page-intro"><div className="eyebrow">THE PROJECT / 04</div><h1>BUILT FOR THE<br/><em>LOVE OF MACHINES.</em></h1><p>ROCK MOTORS is an independent automotive discovery project built to bring car culture, manufacturers and vehicle knowledge together.</p></div>
        <div className="about-card"><div className="about-symbol">RM</div><div><div className="eyebrow">FOUNDER & DEVELOPER</div><h2>ESAKKI DURAI</h2><p>Building ROCK MOTORS as a growing automotive archive — one manufacturer, one model and one verified detail at a time.</p></div></div>
        <div className="source-note"><Info size={16}/><p>ROCK MOTORS is an independent project and is not affiliated with the vehicle manufacturers listed. Data availability and accuracy depend on the source.</p></div>
      </main>}

      <footer className="footer"><div className="footer-brand">ROCK <span>MOTORS</span></div><p>THE WORLD OF AUTOMOBILES, IN ONE PLACE.</p><span>© 2026 ROCK MOTORS · INDEPENDENT PROJECT</span></footer>
    </div>
  );
}

export default App;