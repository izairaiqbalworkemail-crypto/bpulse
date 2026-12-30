function Draw({ dPath, at }: { dPath: string; at: number }) {
  return <path d={dPath} pathLength={1} style={{ animationDelay: at + "ms" }} />;
}

export function LahoreLine() {
  const arch = (x: number, w: number, h: number) =>
    `M${x} 120V${120 - h + w * 0.55}c0-${w * 0.3} ${w * 0.2}-${w * 0.42} ${w / 2}-${w * 0.55} ${w * 0.3} ${w * 0.13} ${w / 2} ${w * 0.25} ${w / 2} ${w * 0.55}V120`;
  return (
    <svg
      viewBox="0 0 1200 124"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
    >
      <g opacity={0.9}>
        <Draw dPath="M0 120H1200" at={0} />
        {/* arcade */}
        {[0, 1, 2, 3, 4].map((i) => (
          <Draw key={i} dPath={arch(60 + i * 58, 44, 62)} at={150 + i * 90} />
        ))}
        <Draw dPath="M46 120V46h318v74M46 58h318" at={100} />
        {/* minaret */}
        <Draw
          dPath="M420 120V30h22v90M414 30h34M424 30V18h14v12M431 18c-7-5-7-11 0-16 7 5 7 11 0 16M420 62h22M420 90h22"
          at={500}
        />
        {/* the great dome */}
        <Draw
          dPath="M500 120V78h180v42M512 78c-8-34 30-48 78-66 48 18 86 32 78 66M590 12V2M540 120V98c0-8 6-12 10-14 4 2 10 6 10 14v22M620 120V98c0-8 6-12 10-14 4 2 10 6 10 14v22"
          at={700}
        />
        <Draw
          dPath="M738 120V30h22v90M732 30h34M742 30V18h14v12M749 18c-7-5-7-11 0-16 7 5 7 11 0 16M738 62h22M738 90h22"
          at={900}
        />
        {/* the low city */}
        <Draw
          dPath="M820 120V84h50v36M836 84V70h18v14M900 120V60h60v60M912 74h10M938 74h10M912 92h10M938 92h10M990 120V92h44v28M1060 120V72c0-10 8-16 16-20 8 4 16 10 16 20v48M1120 120V96h50v24"
          at={1050}
        />
      </g>
    </svg>
  );
}
