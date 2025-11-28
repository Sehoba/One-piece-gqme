
const memory = {
  history: [],
  context: {}
};

const app = {
  simulate: async (method, path, body) => {
    console.log(`[Server Simulation] ${method} ${path}`, body);

    if (path === '/agent' && method === 'POST') {
      const input = body?.input || '';
      memory.history.push({ role: 'user', content: input });

      let responseData = {};

      if (input.toLowerCase().includes('plan:')) {
        responseData = {
          message: "Plan wird erstellt...",
          plan: [
            "1. Analyse der Anforderung: " + input.replace('plan:', '').trim(),
            "2. Websuche nach relevanten Informationen",
            "3. Zusammenfassung der Ergebnisse",
            "4. Erstellung des Berichts"
          ]
        };
      } else if (input.toLowerCase().includes('suche') || input.toLowerCase().includes('search')) {
        // Real Live Search using Wikipedia API (CORS friendly)
        const query = input.replace(/suche:|search:/i, '').trim();
        try {
          const wikiResponse = await fetch(`https://de.wikipedia.org/w/api.php?action=query&list=search&prop=info&inprop=url&utf8=&format=json&origin=*&srlimit=3&srsearch=${encodeURIComponent(query)}`);
          const wikiData = await wikiResponse.json();

          if (wikiData.query && wikiData.query.search) {
             const results = wikiData.query.search.map(item => ({
               title: item.title,
               snippet: item.snippet.replace(/<[^>]*>?/gm, ''), // Remove HTML tags
               url: `https://de.wikipedia.org/wiki/${encodeURIComponent(item.title)}`
             }));

             responseData = {
               message: `Gefunden: ${results.length} Ergebnisse für "${query}"`,
               results: results
             };
          } else {
             responseData = {
               message: `Keine Ergebnisse für "${query}" gefunden.`,
               results: []
             };
          }
        } catch (error) {
          responseData = {
             message: "Fehler bei der Websuche.",
             error: error.toString()
          };
        }

      } else {
        responseData = {
          message: "Eingabe empfangen.",
          analysis: "Konnte keine spezifische Aktion ableiten (nutze 'plan:' oder 'suche:')."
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
