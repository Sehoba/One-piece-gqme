
const memory = {
  history: [],
  context: {}
};

const app = {
  simulate: (method, path, body) => {
    console.log(`[Server Simulation] ${method} ${path}`, body);

    if (path === '/agent' && method === 'POST') {
      const input = body?.input || '';
      memory.history.push({ role: 'user', content: input });

      let responseData = {};

      if (input.toLowerCase().includes('plan:')) {
        responseData = {
          message: "Plan wird erstellt...",
          plan: [
            "1. Analyse der Anforderung",
            "2. Websuche nach relevanten Informationen",
            "3. Zusammenfassung der Ergebnisse",
            "4. Erstellung des Berichts"
          ]
        };
      } else if (input.toLowerCase().includes('such')) {
        responseData = {
          message: "Suche im Web...",
          results: [
            { title: "Ergebnis 1: Einführung in Agenten", url: "https://example.com/agent1" },
            { title: "Ergebnis 2: Browser-Automatisierung", url: "https://example.com/browser-auto" }
          ]
        };
      } else {
        responseData = {
          message: "Eingabe empfangen.",
          analysis: "Konnte keine spezifische Aktion ableiten (nutze 'plan:' oder 'suche')."
        };
      }

      memory.history.push({ role: 'agent', content: responseData });
      return { status: 200, data: responseData };
    }

    if (path === '/memory' && method === 'GET') {
      return { status: 200, data: memory };
    }

    return { status: 404, data: { error: 'Not Found' } };
  }
};

export default app;
