const paths = {
  lens: "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18ZM8 4l5 8m6-6h-8m10 8-5-8M15 21l4-7M5 18h9M3 10l5 8",
  film: "M3 9h18v11H3zM3 9 2 5l18-4 1 4zM7 4l3 3m3-4 3 3",
  filter: "M15 9a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM21 15a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z",
  generate: "M12 2c0 6-3 9-9 10 6 1 9 4 9 10 1-6 4-9 10-10-6-1-9-4-10-10Z",
  load: "M12 3v12m-5-5 5 5 5-5M4 14v6h16v-6",
  connection: "m5 8 4-4m6 10 4-4M7 6l11 11m-3-9 2-2m-5-1 2-2M5 10c-3 4-1 7 2 8s6 0 8-3M6 18l-3 3",
  brand: "M2 21V3h13v4H6v10l-4 4Zm5 0 4-4h7V8h4v13H7ZM18 2h4v4h-4z"
};

export function StudioIcon({ name }: { name: keyof typeof paths }) {
  return <svg className="studio-icon" aria-hidden="true" viewBox="0 0 24 24"
    fill={name === "brand" ? "currentColor" : "none"} stroke={name === "brand" ? "none" : "currentColor"}
    strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}
