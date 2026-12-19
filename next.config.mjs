import { fileURLToPath } from "node:url";
/** @type {import("next").NextConfig} */
const config={
  outputFileTracingRoot:fileURLToPath(new URL(".",import.meta.url)),
  reactStrictMode:true,
  poweredByHeader:false,
  images:{unoptimized:true},
  async headers(){return [{source:"/api/:path*",headers:[{key:"Cache-Control",value:"private, no-store"}]}];},
};
export default config;
