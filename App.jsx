
import { useEffect, useMemo, useState } from "react";
import {
  Search, CarFront, Globe2, ArrowUpRight, Menu, X,
  ChevronRight, RefreshCw, Database, Info, ArrowLeft
} from "lucide-react";

const API = "https://vpic.nhtsa.dot.gov/api/vehicles";

const featured = [
  ["Toyota","Supra"],["Toyota","Land Cruiser"],["Toyota","Camry"],
  ["Honda","Civic"],["Honda","Accord"],["Honda","City"],
  ["BMW","M3"],["BMW","M5"],["BMW","3 Series"],
  ["Mercedes-Benz","C-Class"],["Mercedes-Benz","E-Class"],
  ["Mercedes-Benz","AMG GT"],["Audi","RS7"],["Audi","R8"],
  ["Audi","A6"],["Volkswagen","Golf"],["Volkswagen","Virtus"],
  ["Volkswagen","Polo"],["Porsche","911"],["Porsche","Cayenne"],
  ["Nissan","GT-R"],["Nissan","Skyline"],["Nissan","Z"],
  ["Ford","Mustang"],["Ford","F-150"],["Chevrolet","Corvette"],
  ["Chevrolet","Camaro"],["Dodge","Charger"],
  ["Lamborghini","Huracan"],["Lamborghini","Revuelto"],
  ["Ferrari","488"],["Ferrari","296 GTB"],["McLaren","720S"],
  ["McLaren","Artura"],["Hyundai","Creta"],["Hyundai","i20"],
  ["Kia","Seltos"],["Kia","EV6"],["Mahindra","Thar"],
  ["Mahindra","Scorpio"],["Tata","Nexon"],["Tata","Harrier"],
  ["Jeep","Wrangler"],["Land Rover","Defender"],["Volvo","XC90"],
  ["Lexus","LFA"],["Subaru","WRX"],["Mazda","MX-5"],
  ["Mitsubishi","Lancer Evolution"],["Bugatti","Chiron"]
];

const brandFallback = [
  "Acura","Alfa Romeo","Aston Martin","Audi","Bentley","BMW",
  "Bugatti","BYD","Cadillac","Chevrolet","Chrysler","Citroen",
  "Dacia","Dodge","Ferrari","Fiat","Ford","Genesis","GMC",
  "Honda","Hyundai","Infiniti","Isuzu","Jaguar","Jeep","Kia",
  "Koenigsegg","Lamborghini","Land Rover","Lexus","Lotus",
  "Maserati","Mazda","McLaren","Mercedes-Benz","MG","Mini",
  "Mitsubishi","Nissan","Pagani","Peugeot","Porsche","Ram",
  "Renault","Rolls-Royce","Skoda","Subaru","Suzuki","Tata",
  "Tesla","Toyota","Volkswagen","Volvo"
];

function VehicleImage({ brand, model }) {
  const [imageUrl, setImageUrl] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setImageUrl("");
    setFailed(false);

    const search = encodeURIComponent(`${brand} ${model} car`);
    const url =
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${search}&gsrnamespace=6&gsrlimit=5&prop=imageinfo&iiprop=url&iiurlwidth=900&format=json&origin=*`;

    fetch(url)
      .then(r => {
        if (!r.ok) throw new Error("Image search failed");
        return r.json();
      })
      .then(data => {
        const pages = Object.values(data?.query?.pages || {});
        const image = pages.find(p =>
          p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url
        );
        const src = image?.imageinfo?.[0]?.thumburl ||
                    image?.imageinfo?.[0]?.url;

        if (!cancelled && src) setImageUrl(src);
        else if (!cancelled) setFailed(true);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => { cancelled = true; };
  }, [brand, model]);

  if (imageUrl) {
    return (
      <img
        className="vehicle-photo"
        src={imageUrl}
        alt={`${brand} ${model}`}
        loading="lazy"
        style={{width:"100%",height:"100%",objectFit:"contain"}}
        onError={() => {
          setImageUrl("");
          setFailed(true);
        }}
      />
    );
  }

  return (
    <div className="vehicle-photo-placeholder"
      style={{width:"100%",height:"100%",display:"flex",
      alignItems:"center",justifyContent:"center"}}>
      {failed
        ? <CarFront size={75} strokeWidth={0.8}/>
        : <span className="photo-loading">LOADING PHOTO</span>}
    </div>
  );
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
  const [selectedCar, setSelectedCar] = useState(null);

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
      setError("Live database connection failed. Please retry.");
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
      const res = await fetch(
        `${API}/GetModelsForMake/${encodeURIComponent(make)}?format=json`
      );
      if (!res.ok) throw new Error("API response error");

      const data = await res.json();
      const list = (data.Results || []).map(x => x.Model_Name).filter(Boolean);
      setModels([...new Set(list)].sort((a,b) => a.localeCompare(b)));
    } catch {
      setError(`${make} models could not be loaded. Try again.`);
    } finally {
      setLoadingModels(false);
    }
  }

  useEffect(() => { loadMakes(); }, []);

  const visibleFeatured = useMemo(
    () => featured.filter(([brand, model]) =>
      `${brand} ${model}`.toLowerCase().includes(query.toLowerCase())
    ),
    [query]
  );

  const visibleMakes = useMemo(
    () => makes.filter(m =>
      m.toLowerCase().includes(makeSearch.toLowerCase())
    ),
    [makes, makeSearch]
  );

  function navigate(next) {
    setPage(next);
    setMobileOpen(false);
    setQuery("");
    setSelectedCar(null);
  }

  function openCar(brand, model) {
    setSelectedCar({brand, model});
    setPage("details");
    window.scrollTo({top:0, behavior:"smooth"});
  }

  function CarCard({brand, model, index}) {
    return (
      <button className="car-card" onClick={() => openCar(brand,model)}>
        <div className="car-visual">
          <span className="car-number">{String(index+1).padStart(2,"0")}</span>
          <VehicleImage brand={brand} model={model}/>
          <span className="visual-tag">ROCK / MOTORS</span>
        </div>
        <div className="car-info">
          <div><span>{brand}</span><h3>{model}</h3></div>
          <ArrowUpRight size={18}/>
        </div>
      </button>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => navigate("home")}>
          <span className="brand-mark">R</span>
          <span>ROCK<span className="brand-light"> MOTORS</span>
            <small>THE AUTOMOTIVE ARCHIVE</small>
          </span>
        </button>

        <nav className={mobileOpen ? "nav nav-open" : "nav"}>
          <button className={page==="home"?"active":""} onClick={() => navigate("home")}>Home</button>
          <button className={page==="cars"?"active":""} onClick={() => navigate("cars")}>Explore Cars</button>
          <button className={page==="makers"?"active":""} onClick={() => navigate("makers")}>Manufacturers</button>
          <button className={page==="about"?"active":""} onClick={() => navigate("about")}>About</button>
        </nav>

        <button className="menu-btn" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X/> : <Menu/>}
        </button>
      </header>

      {page === "home" && (
        <main>
          <section className="hero">
            <div className="hero-glow"></div>
            <div className="hero-content">
              <div className="eyebrow"><span className="live-dot"></span> GLOBAL AUTOMOTIVE DATABASE</div>
              <h1>THE WORLD<br/>OF <em>MOTORS.</em></h1>
              <p>Explore legendary machines, discover manufacturers and dive into the ever-growing world of automobiles.</p>

              <div className="hero-actions">
                <button className="primary-btn" onClick={() => navigate("cars")}>Explore vehicles <ArrowUpRight size={17}/></button>
                <button className="text-btn" onClick={() => navigate("makers")}>Browse manufacturers <ChevronRight size={16}/></button>
              </div>

              <div className="hero-stats">
                <div><strong>{makes.length ? `${makes.length}+` : "50+"}</strong><span>LIVE MAKERS*</span></div>
                <div><strong>50+</strong><span>FEATURED CARS</span></div>
                <div><strong>FREE</strong><span>DATA ACCESS</span></div>
              </div>
              <p className="tiny-note">*Manufacturer count depends on the free public data source.</p>
            </div>

            <div className="hero-art">
              <div className="orbit orbit-one"></div>
              <div className="orbit orbit-two"></div>
              <div className="hero-car" style={{height:300,width:"100%"}}>
                <VehicleImage brand="Porsche" model="911"/>
              </div>
              <div className="art-label">ENGINEERED TO MOVE <span>RM / 001</span></div>
            </div>
            <div className="hero-index">01 <span>/</span> 04</div>
          </section>

          <section className="section featured-section">
            <div className="section-heading">
              <div><div className="eyebrow">CURATED COLLECTION</div><h2>FEATURED <em>MACHINES</em></h2></div>
              <button className="outline-btn" onClick={() => navigate("cars")}>View all cars <ArrowUpRight size={16}/></button>
            </div>

            <div className="search-wrap">
              <Search size={18}/>
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search featured cars or brands..."/>
            </div>

            <div className="car-grid">
              {visibleFeatured.map(([brand,model],i) =>
                <CarCard key={`${brand}-${model}`} brand={brand} model={model} index={i}/>
              )}
            </div>
          </section>

          <section className="data-banner">
            <div className="data-icon"><Database size={27}/></div>
            <div><div className="eyebrow">LIVE PUBLIC DATA</div><h2>DISCOVER MORE THAN THE COLLECTION.</h2><p>Browse manufacturer and model names from a free public automotive database.</p></div>
            <button className="primary-btn" onClick={() => navigate("makers")}>Open live database <ArrowUpRight size={17}/></button>
          </section>
        </main>
      )}

      {page === "cars" && (
        <main className="page-main">
          <div className="page-intro">
            <div className="eyebrow">THE GARAGE / 01</div>
            <h1>EXPLORE <em>CARS.</em></h1>
            <p>Explore our featured collection and open a vehicle to discover its profile.</p>
          </div>
          <div className="search-wrap large">
            <Search size={18}/>
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search brand or model..."/>
          </div>
          <div className="car-grid">
            {visibleFeatured.map(([brand,model],i) =>
              <CarCard key={`${brand}-${model}`} brand={brand} model={model} index={i}/>
            )}
          </div>
          {visibleFeatured.length===0 && <div className="empty">No featured cars match your search.</div>}
          <div className="inline-cta">
            <div><h3>Looking for another model?</h3><p>Browse manufacturers to discover more model names.</p></div>
            <button className="primary-btn" onClick={() => navigate("makers")}>Browse manufacturers <ArrowUpRight size={16}/></button>
          </div>
        </main>
      )}

      {page === "details" && selectedCar && (
        <main className="page-main">
          <button className="outline-btn" onClick={() => navigate("cars")}><ArrowLeft size={16}/> Back to cars</button>
          <div className="page-intro">
            <div className="eyebrow">ROCK MOTORS / VEHICLE PROFILE</div>
            <h1>{selectedCar.brand}<br/><em>{selectedCar.model}</em></h1>
            <p>Vehicle profile and image collection.</p>
          </div>

          <div style={{width:"100%",height:"min(60vw,480px)",minHeight:260,background:"#151b22",borderRadius:12,overflow:"hidden",marginBottom:30}}>
            <VehicleImage brand={selectedCar.brand} model={selectedCar.model}/>
          </div>

          <div className="about-card">
            <div className="about-symbol">RM</div>
            <div>
              <div className="eyebrow">VEHICLE INFORMATION</div>
              <h2>{selectedCar.brand} {selectedCar.model}</h2>
              <p><strong>Manufacturer:</strong> {selectedCar.brand}</p>
              <p><strong>Model:</strong> {selectedCar.model}</p>
              <p>Detailed verified specifications are not yet available for this vehicle in the current database.</p>
            </div>
          </div>
          <div className="source-note"><Info size={16}/><p>Vehicle images are searched from Wikimedia Commons. Image availability and exact model match may vary. Specifications will be added when verified data is available.</p></div>
        </main>
      )}

      {page === "makers" && (
        <main className="page-main">
          <div className="page-intro"><div className="eyebrow">LIVE DATABASE / 02</div><h1>THE <em>MAKERS.</em></h1><p>Search manufacturers and load available model names.</p></div>
          <div className="database-status">
            <span className={loadingMakes?"pulse-dot":"live-dot"}></span>
            <span>{loadingMakes?"Connecting to free public database...":`Database ready · ${makes.length} manufacturers loaded`}</span>
            <button onClick={loadMakes} disabled={loadingMakes}><RefreshCw size={15}/> Refresh</button>
          </div>
          {error && <div className="error-note"><Info size={17}/>{error}</div>}
          <div className="database-layout">
            <section className="maker-panel">
              <div className="panel-head"><h2>MANUFACTURERS</h2><span>{visibleMakes.length}</span></div>
              <div className="search-wrap"><Search size={17}/><input value={makeSearch} onChange={e => setMakeSearch(e.target.value)} placeholder="Find a manufacturer..."/></div>
              <div className="maker-list">
                {visibleMakes.map((make,i) =>
                  <button key={make} className={selectedMake===make?"maker-row selected":"maker-row"} onClick={() => chooseMake(make)}>
                    <span className="maker-index">{String(i+1).padStart(2,"0")}</span><strong>{make}</strong><ChevronRight size={17}/>
                  </button>
                )}
                {loadingMakes && <div className="loading-block">Loading manufacturers...</div>}
              </div>
            </section>
            <section className="models-panel">
              <div className="panel-head"><div><div className="eyebrow">MODEL DIRECTORY</div><h2>{selectedMake || "SELECT A MAKER"}</h2></div>{selectedMake && <span>{models.length} MODELS</span>}</div>
              {!selectedMake && <div className="model-empty"><Globe2 size={44}/><h3>Choose a manufacturer</h3><p>Available model names will appear here.</p></div>}
              {loadingModels && <div className="loading-block">Loading {selectedMake} models...</div>}
              {!loadingModels && selectedMake && models.length>0 &&
                <div className="model-grid">
                  {models.map((model,i) =>
                    <button key={model} className="model-item" onClick={() => openCar(selectedMake,model)}>
                      <span>{String(i+1).padStart(3,"0")}</span><strong>{model}</strong><ArrowUpRight size={15}/>
                    </button>
                  )}
                </div>
              }
              {!loadingModels && selectedMake && models.length===0 && !error &&
                <div className="model-empty"><Info size={35}/><h3>No models returned</h3><p>This public source may not contain model data for this manufacturer.</p></div>
              }
            </section>
          </div>
          <div className="source-note"><Info size={16}/><p><strong>About this data:</strong> This free NHTSA public API mainly covers US market data. It does not contain every worldwide car, complete specifications, all generations or photos.</p></div>
        </main>
      )}

      {page === "about" && (
        <main className="page-main about-page">
          <div className="page-intro"><div className="eyebrow">THE PROJECT / 04</div><h1>BUILT FOR THE<br/><em>LOVE OF MACHINES.</em></h1><p>ROCK MOTORS is an independent automotive discovery project built to bring car culture, manufacturers and vehicle knowledge together.</p></div>
          <div className="about-card"><div className="about-symbol">RM</div><div><div className="eyebrow">FOUNDER & DEVELOPER</div><h2>ESAKKI DURAI</h2><p>Building ROCK MOTORS as a growing automotive archive — one manufacturer, one model and one verified detail at a time.</p></div></div>
          <div className="source-note"><Info size={16}/><p>ROCK MOTORS is an independent project and is not affiliated with the vehicle manufacturers listed. Data availability and accuracy depend on the source.</p></div>
        </main>
      )}

      <footer className="footer">
        <div className="footer-brand">ROCK <span>MOTORS</span></div>
        <p>THE WORLD OF AUTOMOBILES, IN ONE PLACE.</p>
        <span>© 2026 ROCK MOTORS · INDEPENDENT PROJECT</span>
      </footer>
    </div>
  );
}

export default App;
