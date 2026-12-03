import React, { useState } from 'react';
import AgentWebApp from './AgentWebApp';
import './App.css';

// Simple SVG Icons components
const HomeIcon = () => (
  <svg className="icon-svg" viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>
);
const PlusIcon = () => (
  <svg className="icon-svg" viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
);
const MicIcon = () => (
  <svg className="icon-svg" viewBox="0 0 24 24"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/><path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/></svg>
);
const StopIcon = () => (
  <svg className="icon-svg" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" /></svg>
);
const MenuIcon = () => (
  <svg className="icon-svg" viewBox="0 0 24 24"><path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>
);
const TabsIcon = () => (
  <div style={{border: '2px solid currentColor', borderRadius: '4px', width: '18px', height: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 'bold'}}>18</div>
);
const SearchIcon = () => (
  <svg className="icon-svg" viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 3 13.09 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
);
const SparklesIcon = () => (
  <svg className="icon-svg" viewBox="0 0 24 24" style={{fill: '#10a37f'}}><path d="M9 21.0344C8.75628 20.8996 8.59964 20.6558 8.57143 20.3792L8.35714 18.2714C8.32893 17.9948 8.44179 17.7239 8.65357 17.5502L10.3393 16.1679C10.5511 15.9942 10.6639 15.7233 10.6357 15.4468L10.4214 13.3389C10.3932 13.0624 10.5499 12.8186 10.7936 12.6838L12.5786 11.6938C12.8223 11.5591 13.1207 11.5591 13.3645 11.6938L15.1495 12.6838C15.3932 12.8186 15.5499 13.0624 15.5217 13.3389L15.3074 15.4468C15.2792 15.7233 15.392 15.9942 15.6038 16.1679L17.2895 17.5502C17.5013 17.7239 17.6141 17.9948 17.5859 18.2714L17.3716 20.3792C17.3434 20.6558 17.1868 20.8996 16.943 21.0344L15.158 22.0244C14.9143 22.1591 14.6159 22.1591 14.3721 22.0244L12.5871 21.0344C12.3434 20.8996 12.1868 20.6558 12.1586 20.3792L11.9443 18.2714C11.9161 17.9948 12.0289 17.7239 12.2407 17.5502L13.9264 16.1679C14.1382 15.9942 14.2511 15.7233 14.2229 15.4468L14.0086 13.3389C13.9804 13.0624 14.137 12.8186 14.3807 12.6838L16.1657 11.6938M12 2L4 7V17L12 22L20 17V7L12 2Z"/></svg>
);

function App() {
  const [showAgent, setShowAgent] = useState(true);

  if (showAgent) {
    return (
      <div className="app-container" style={{overflow: 'auto'}}>
        <div style={{padding: '10px', background: '#333', textAlign: 'right'}}>
          <button onClick={() => setShowAgent(false)} style={{padding: '5px 10px'}}>Zurück zur Demo</button>
        </div>
        <AgentWebApp />
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Top Bar (Browser UI simulation) */}
      <div className="browser-bar">
        <HomeIcon />
        <div className="url-bar">
          <SearchIcon />
          <span style={{marginLeft: '8px'}}>chatgpt.com/c/69...</span>
        </div>
        <PlusIcon />
        <TabsIcon />
        <MenuIcon />
      </div>

      <div style={{position: 'absolute', top: '50px', right: '10px', zIndex: 1000}}>
         <button onClick={() => setShowAgent(true)} style={{padding: '8px 16px', borderRadius: '20px', background: '#10a37f', color: 'white', border: 'none', cursor: 'pointer', fontWeight: 'bold'}}>
           Agenten-Modus öffnen
         </button>
      </div>

      {/* Main Chat Area */}
      <div className="chat-area">
        {/* Model Selector */}
        <div className="model-selector">
           <SparklesIcon />
           <span>ChatGPT 5.1 Instant</span>
           <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M7 10l5 5 5-5z"/></svg>
        </div>

        {/* Bot Response */}
        <div className="message bot">
          <ul style={{paddingLeft: '20px', margin: 0}}>
            <li>Bei explizit sehr niedrigen Preisangeboten (z. B. VTech ab ~7 €) schnell zuschlagen, damit ein Händler nicht ausverkauft.</li>
            <li>Größere Sets (Chicco, Toniebox, Fisher-Price) können zeitweise knapp werden, doch vielfach bestehen mehrere Händlerangebote; Preisvergleich nutzen, ggf. schneller Kauf bei akzeptablem Preis statt Warten.</li>
          </ul>
          <p style={{fontWeight: 'bold', marginTop: '10px'}}>Fazit:</p>
          <p>Mit diesen sechs Picks hast du Bestseller-taugliche Weihnachtsgeschenke, die praktisch sofort verfügbar sind, für 1-jährige oder knapp darüber unmittelbar Sinn machen und sich nach Auspacken sofort positiv bemerkbar machen – vom Mini-Budget bis zum soliden Hauptgeschenk.</p>

          <div className="product-card">
            <div className="product-thumb">
               {/* Placeholder image for the toy truck */}
               <div style={{width:'20px', height:'20px', background:'orange', borderRadius:'50%'}}></div>
            </div>
            <div>
              <div style={{fontWeight: 'bold', fontSize: '14px'}}>View products &gt;</div>
              <div style={{fontSize: '12px', color: '#888'}}>Liked · 5 not interested</div>
            </div>
          </div>

          <div style={{display: 'flex', gap: '15px', marginTop: '10px', color: '#aaa'}}>
             <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14z"/></svg>
             <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-1.91l-.01-.01L23 10z"/></svg>
             <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24" style={{transform: 'scaleY(-1)'}}><path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-1.91l-.01-.01L23 10z"/></svg>
             <div style={{fontSize: '12px'}}>Quellen</div>
          </div>
        </div>

        {/* User Message */}
        <div className="message user">
          <div style={{color: 'white'}}>
            Erstelle Angebot Liste 100stk Artikel amazon black friday, und 5 andere best Kinder Spielzeug Webseite Premium Geschenke bis 50€, sortiere billig bis teuer
          </div>
        </div>

        {/* Bot Action / Browser Overlay */}
        <div className="message bot">
           <div style={{display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', marginBottom: '5px'}}>
             <span>Versucht, Produkt auf MyToys zu finden</span>
             <span>•••</span>
           </div>

           <div className="browser-overlay">
              {/* Context Menu Overlay */}
              <div className="context-menu">
                <div className="menu-item"><svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M3 17h18v2H3zm0-7h18v5H3zm0-4h18v2H3z"/></svg> Aktivität</div>
                <div className="menu-item"><SparklesIcon /> Browser übernehmen</div>
                <div className="menu-item"><StopIcon /> Anhalten</div>
              </div>

              <div className="browser-header">
                <div style={{width:'10px', height:'10px', borderRadius:'50%', background:'#5f6368'}}></div>
                <span>arudino.de</span>
              </div>
              <div className="browser-content">
                 <div style={{fontSize: '40px', marginBottom: '10px'}}>📄</div>
                 <h3 style={{color: '#333'}}>This site can&apos;t be reached</h3>
                 <p style={{fontSize: '10px', color: '#666', maxWidth: '80%'}}>
                   The webpage at <strong>https://www.arudino.de/BRIO-Push-Go-Giraffe</strong> might be temporarily down or it may have moved permanently to a new web address.
                 </p>
                 <p style={{fontSize: '8px', color: '#888', marginTop: '5px'}}>ERR_TUNNEL_CONNECTION_FAILED</p>
              </div>
              <div style={{height: '3px', background: 'linear-gradient(90deg, white, blue)', width: '100%', position: 'absolute', bottom: '20px'}}>
                <div style={{position: 'absolute', right: '10px', top: '-15px', fontSize: '10px', fontWeight: 'bold'}}>LIVE</div>
              </div>
           </div>
        </div>
      </div>

      {/* Input Bar */}
      <div className="input-bar">
        <div className="plus-btn">+</div>
        <input className="input-field" type="text" placeholder="Stelle irgendeine Frage" />
        <div className="action-btn">
          <MicIcon />
        </div>
        <div className="action-btn stop-btn">
          <StopIcon />
        </div>
      </div>
    </div>
  )
}

export default App
