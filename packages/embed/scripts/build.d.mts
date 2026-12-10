export declare const SCRIPT_FILE: string;
export declare const STYLESHEET_FILE: string;
export declare function bundle(): Promise<{
  js: string;
  css: string;
  chunks: { fileName: string; code: string }[];
}>;
