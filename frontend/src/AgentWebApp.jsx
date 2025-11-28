import React, { useState } from 'react';
import app from './express_agent_server.js';

const AgentWebApp = () => {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('Warte auf Eingabe...');

  const callAgent = async () => {
    // Simulate async network call
    await new Promise(resolve => setTimeout(resolve, 500));
    const result = await app.simulate('POST', '/agent', { input });
    setOutput(JSON.stringify(result.data, null, 2));
  };

  const loadMemory = async () => {
    // Simulate async network call
    await new Promise(resolve => setTimeout(resolve, 500));
    const result = await app.simulate('GET', '/memory');
    setOutput(JSON.stringify(result.data, null, 2));
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial', background: '#111', color: '#eee', minHeight: '100vh' }}>
      <h1>Agent Modus Web-App</h1>
      <div style={{ background: '#222', padding: '20px', borderRadius: '10px' }}>
        <h2>Agent-Eingabe</h2>
        <textarea
          id="agentInput"
          placeholder="z.B.: plan:WebApp bauen"
          style={{ width: '100%', height: '80px', background: '#000', color: '#0f0', padding: '10px', border: '1px solid #444', boxSizing: 'border-box' }}
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <br />
        <div style={{ marginTop: '10px' }}>
          <button onClick={callAgent} style={buttonStyle}>/agent ausführen</button>
          <button onClick={loadMemory} style={buttonStyle}>Memory anzeigen</button>
        </div>
        <h2>Ausgabe</h2>
        <pre id="output" style={{ background: '#000', padding: '20px', color: '#0f0', minHeight: '150px', overflowX: 'auto' }}>
          {output}
        </pre>
      </div>
    </div>
  );
};

const buttonStyle = {
  padding: '10px 20px',
  margin: '5px',
  background: '#444',
  color: '#fff',
  border: '0',
  borderRadius: '5px',
  cursor: 'pointer',
  fontSize: '14px'
};

export default AgentWebApp;
