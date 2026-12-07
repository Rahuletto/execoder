import Head from "next/head";
import dynamic from "next/dynamic";
import { useRouter } from "next/router";

import Dropdown from "react-dropdown";
import "react-dropdown/style.css";

const CodeEditor = dynamic(() => import("../components/CodeEditor").then((mod) => mod.default), {
  ssr: false,
});
import styles from "../styles/Home.module.css";

import React, { useEffect, useState, useCallback } from "react";

import { fromString, getCompilers } from "wandbox-api-updated/lib";

import { loadLanguage } from "@uiw/codemirror-extensions-langs";
import { Languages, LanguagesArray, LanguagesOption } from "../utils/languages";

import { BsFillPlayFill } from "react-icons/bs";
import { FaPlus } from "react-icons/fa";
import { GetServerSidePropsContext } from "next";

export default function Code() {
  const router = useRouter();

  const [code, setCode] = useState("");
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");

  const [compiling, setCompiling] = useState(false);

  const [compiler, setCompiler] = useState<string>(null);
  const [list, setList] = useState<{ value: string; label: string }[]>([]);

  const [lang, setLang] = useState("javascript");
  const [language, setLanguage] = useState(loadLanguage(lang as Parameters<typeof loadLanguage>[0]));

  const [theme, setTheme] = useState<"light" | "dark" | string>();

  useEffect(() => {
    setTheme(localStorage.getItem("theme") || "dark");
    setCode(router.query.prog as string);
    setLang((router.query.lang as string).replaceAll("cpp", "objectiveCpp"));
  }, []);

  useEffect(() => {
    setLanguage(loadLanguage(lang as Parameters<typeof loadLanguage>[0]));

    getCompilers(
      LanguagesArray.find((a) => a.language == lang)?.key ||
        LanguagesArray.find((a) => a.language == "c").key,
    ).then((c) => {
      const l: { value: string; label: string }[] = [];
      c.forEach((comp) => {
        l.push({
          value: comp.name,
          label: comp["display-name"] + " " + comp.version.replace(/ *\([^)]*\) */g, ""),
        });
      });

      setCompiler(c[0].name);
      setList(l);
    });
  }, [lang]);

  const onChange = useCallback((value: string) => {
    setCode(value);
    return;
  }, []);

  function run() {
    setError("");
    setOutput("");
    setCompiling(true);

    fromString({
      code: code,
      compiler: compiler,
      save: false,
      stdin: input,
    })
      .then((out) => {
        if (out.program_error || out.compiler_error)
          setError(out.program_error ? out.program_error : out.compiler_error);
        if (out.program_output) setOutput(out.program_output);

        setCompiling(false);
        console.log(out);
      })
      .catch((err) => {
        setError(err);
        setCompiling(false);
        console.error(err);
      });
  }

  function newCoder() {
    const confirmation = confirm(
      "Are you sure you want to create new coder?\nThe contents will not be saved!",
    );
    if (confirmation == true) {
      localStorage.setItem("code", "");
      localStorage.setItem("inp", "");
      localStorage.setItem("lang", "javascript");

      router.reload();
    } else return;
  }

  return (
    <>
      <Head>
        <title>Run | Execoder</title>
        <meta name="description" content="Execute Code if you need" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.png" />
      </Head>
      <main>
        <header>
          <h1>Execoder</h1>
          <button className={styles.newCoder} onClick={() => newCoder()}>
            <FaPlus /> New Coder
          </button>
        </header>
        <div className={styles.grid}>
          <div className={styles.codeWrapper}>
            <p>Code Editor</p>
            <div className={styles.runtime}>
              {compiling ? (
                <button className={styles.compiling} disabled>
                  Compiling
                </button>
              ) : (
                <button className={styles.run} onClick={() => run()}>
                  <BsFillPlayFill /> Run
                </button>
              )}
              <Dropdown
                options={LanguagesOption}
                value={lang}
                onChange={(values) => {
                  localStorage.setItem("lang", String(values.value));
                  setLang(values.value);
                }}
              />
            </div>
            <CodeEditor code={code} language={language} theme={theme} onChange={onChange} />
          </div>
          <div className={styles.right}>
            <div className={styles.compilers}>
              <p>Compiler</p>
              <Dropdown
                className="compiler"
                options={list}
                value={compiler}
                onChange={(values) => setCompiler(values.value)}
              />
            </div>
            <div className={styles.boxes}>
              <div className={styles.input}>
                <h2>Input</h2>
                <textarea
                  placeholder="Std Input"
                  value={input}
                  onChange={(e) => {
                    localStorage.setItem("inp", String(e.target.value));
                    setInput(e.target.value);
                  }}
                />
              </div>

              <div
                className={
                  compiling
                    ? styles.compilit
                    : output
                      ? styles.output
                      : error
                        ? styles.error
                        : styles.output
                }
              >
                {!error && !output && compiling ? (
                  <>
                    <h2>Compiling</h2>
                    <pre className={[styles.out, styles.clr].join(" ")}>Beep boop. Boop beep ?</pre>
                  </>
                ) : error && output ? (
                  <>
                    <h2>Terminal</h2>
                    <pre className={styles.err}>{error}</pre>
                    <pre className={styles.out}>{output}</pre>
                  </>
                ) : !error ? (
                  <>
                    <h2>Terminal</h2>
                    <pre className={styles.out}>{output}</pre>
                  </>
                ) : (
                  <>
                    <h2>Error</h2>
                    <pre className={styles.err}>{error}</pre>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  if (!context.query.lang || !context.query.prog)
    return {
      redirect: {
        permanent: false,
        destination: "/",
      },
    };

  return { props: {} };
}
