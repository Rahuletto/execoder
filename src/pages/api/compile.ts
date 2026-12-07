import type { NextApiRequest, NextApiResponse } from "next";
import { LanguagesArray } from "../../utils/languages";
import { fromString, getCompilers } from "../../utils/wandbox";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    // Accept both a pre-parsed JSON body (application/json) and a raw
    // string body containing JSON, as the original handler expected.
    const data = typeof req.body === "string" ? JSON.parse(req.body) : req.body;

    const languageEntry = LanguagesArray.find((a) => a.language == data.language);
    if (!languageEntry) {
      res.status(400).json({ error: `Unknown language: ${data.language}` });
      return;
    }

    const compilers = await getCompilers(languageEntry.key);
    const compiler = compilers[0].name;

    const out = await fromString({
      code: data.code,
      compiler,
      save: false,
      stdin: data.input,
    });

    if (out.program_error || out.compiler_error) {
      res.status(200).json({
        code: data.code,
        compiler,
        input: data.input,
        output: out.program_error ? out.program_error : out.compiler_error,
        error: true,
      });
      return;
    }

    res.status(200).json({
      code: data.code,
      compiler,
      input: data.input,
      output: out.program_output ?? "",
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
}
