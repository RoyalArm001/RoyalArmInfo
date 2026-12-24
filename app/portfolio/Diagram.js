// Illustrations of the tools, separate from live monitoring data.
function Monitor() {
  return <>
    <rect x="70" y="30" width="220" height="120" rx="9" />
    <path d="M70 51h220M140 161h80M180 150v11"/>
    {[82,90,98].map(x => <circle key={x} cx={x} cy="41" r="1.6" fill="currentColor" />)}
    <path opacity=".4" d="M86 72h188M86 101h188M86 130h188M110 60v78M145 60v78M180 60v78M215 60v78M250 60v78" />
    <path strokeWidth="2.6" d="M86 112h28l9-16 11 23 8-8h21l15-45 11 63 12-30 8 11h18l10-17 10 19h24" />
    <circle cx="271" cy="112" r="4" fill="currentColor"/>
  </>;
}

function Patch() {
  return <>
    {[39,111].map(y => <g key={y} transform={`translate(55 ${y})`}>
      <rect width="250" height="40" rx="4" />
      {[9,241].map(x => <circle key={x} cx={x} cy="20" r="2"/>)}
      {Array.from({length:10}, (_,i) => <g key={i} transform={`translate(${18+22*i} 12)`}>
        <path d="M0 0h16v12h-5v4H5v-4H0Z" />
        <path d="M4 3v4M8 3v4M12 3v4" opacity=".6" />
      </g>)}
    </g>)}
    {[0,1,2,3].map(i => <path key={i} strokeWidth="2.5" d={`M${103+i*22} 66c0 52 66 9 66 61`} />)}
  </>;
}

function Explorer() {
  return <>
    {[27,48,69].map(r => <circle key={r} cx="180" cy="95" r={r} opacity=".55"/>)}
    <path d="M180 20v150M105 95h150M180 95l53-51" />
    <path d="M180 95l48.8-48.8A69 69 0 0 1 249 95Z" fill="currentColor" fillOpacity=".2" stroke="none" />
    {[[154,64],[166,112],[217,79],[211,132],[132,95]].map(([x,y]) =>
      <g key={x}><circle cx={x} cy={y} r="4" fill="currentColor"/><circle cx={x} cy={y} r="8" opacity=".5"/></g>)}
    <path d="M217 79h53l14-14h20M154 64H91L76 49H57M124 132H88l-8 8H56" opacity=".8"/>
  </>;
}

export default function Diagram({ variant }) {
  const Art = [Monitor, Patch, Explorer][variant];
  return (
    <div className={"sd-art sd-art-" + variant} aria-hidden="true">
      <svg viewBox="0 0 360 190" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
        <Art />
      </svg>
    </div>
  );
}
