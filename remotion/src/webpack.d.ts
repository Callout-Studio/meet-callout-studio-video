interface ImportMeta {
	webpackContext(path: string, options: { regExp: RegExp; recursive?: boolean }): { (id: string): unknown; keys(): string[] };
}
