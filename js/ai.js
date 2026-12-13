// The only file that talks to the AI. It calls our own proxy, never the provider directly.
const AI = {
  async getFeedback(payload) {
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Feedback request failed (' + res.status + ')');
    return res.json(); // { relevance, summary, strength, tip }
  }
};