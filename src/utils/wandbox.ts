// fetch()-based replacement for the `wandbox-api-updated/lib` calls used by
// this app (compiler list + compile). The original library uses the Node
// `https` client, which cannot run in the browser or in Cloudflare Workers
// (Vite externalizes Node built-ins, leaving an empty stub). These helpers
// call the same Wandbox HTTP API endpoints with the same shapes:
//   GET  https://wandbox.org/api/list.json
//   POST https://wandbox.org/api/compile.json

export type WandboxCompiler = {
  name: string;
  language: string;
  version: string;
  "display-name": string;
  [key: string]: unknown;
};

export type WandboxCompileResult = {
  status?: number;
  compiler_output?: string;
  compiler_error?: string;
  program_output?: string;
  program_error?: string;
  [key: string]: unknown;
};

export async function getCompilers(lang?: string): Promise<WandboxCompiler[]> {
  const res = await fetch("https://wandbox.org/api/list.json");
  if (!res.ok) {
    throw new Error(`Failed to fetch compiler list: HTTP ${res.status}`);
  }
  const dataList = (await res.json()) as WandboxCompiler[];
  if (!lang) {
    return dataList;
  }
  const langToCheck = lang.toLowerCase();
  const list = dataList.filter(
    (compiler) => compiler.language?.toLowerCase() == langToCheck,
  );
  if (list.length == 0) {
    throw new Error(`No matching compilers found for ${lang}.`);
  }
  return list;
}

export async function fromString(opts: {
  code: string;
  compiler: string;
  save: boolean;
  stdin?: string;
}): Promise<WandboxCompileResult> {
  if (!opts.code || opts.code.length == 0) {
    throw new Error("No source provided.");
  }

  const list = await getCompilers().catch(() => {
    throw new Error("Failed to gather list of compilers.");
  });
  const found = list.some(
    (compiler) => compiler.name.toLowerCase() === opts.compiler.toLowerCase(),
  );
  if (!found) {
    throw new Error("Invalid compiler supplied.");
  }

  const res = await fetch("https://wandbox.org/api/compile.json", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(opts),
  });
  if (!res.ok) {
    throw new Error(`Wandbox compile request failed: HTTP ${res.status}`);
  }
  return (await res.json()) as WandboxCompileResult;
}
