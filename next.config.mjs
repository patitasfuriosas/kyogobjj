const isStatic = process.env.NEXT_PUBLIC_STATIC === "1";
/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  ...(isStatic ? { output: "export", trailingSlash: true, images: { unoptimized: true },
    basePath: process.env.NEXT_PUBLIC_BASE_PATH || "" } : {}),
};
