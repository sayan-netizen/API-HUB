function ResponseHeaders({ headers = [] }) {
  if (headers.length === 0) {
    return (
      <div className="p-6 bg-paper/60 border border-dashed border-ink/20 rounded-[4px] text-center text-sm text-muted">
        No response headers were exposed by the server. (Browser CORS policies restrict which headers JavaScript can read.)
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto border border-line rounded-[4px] bg-surface">
      <table className="w-full min-w-[380px] text-left border-collapse">
        <thead>
          <tr className="bg-paper/70 border-b border-line font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
            <th className="px-3 py-2 border-r border-line w-1/3">Header</th>
            <th className="px-3 py-2">Value</th>
          </tr>
        </thead>
        <tbody>
          {headers.map(({ key, value }) => (
            <tr
              key={key}
              className="border-b border-line/70 last:border-b-0 font-mono text-xs"
            >
              <td className="px-3 py-2.5 border-r border-line/70 font-medium text-ink align-top break-all">
                {key}
              </td>
              <td className="px-3 py-2.5 text-muted break-all">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default ResponseHeaders;
