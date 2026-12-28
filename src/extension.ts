import * as vscode from "vscode";
import { LicenseManager } from "./license";
import {
  buildSnippet,
  findMatches,
  formatMatches,
  replaceAllText,
  validatePattern,
  type SnippetLanguage,
} from "./regex";

export function activate(context: vscode.ExtensionContext): void {
  const license = new LicenseManager(
    {
      get: (key) => context.secrets.get(key),
      store: (key, value) => context.secrets.store(key, value),
      delete: (key) => context.secrets.delete(key),
    },
    () => vscode.workspace.getConfiguration("regexlab").get<string>("gumroadProductId", ""),
    fetch,
    () => vscode.workspace.getConfiguration("regexlab").get<string>("allAccessProductId", "")
  );

  const decorationType = vscode.window.createTextEditorDecorationType({
    backgroundColor: "rgba(255, 180, 84, 0.35)",
    border: "1px solid rgba(255, 140, 0, 0.7)",
  });
  context.subscriptions.push(decorationType);

  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBar.command = "regexlab.showLicenseStatus";
  context.subscriptions.push(statusBar);

  const refreshStatusBar = async (): Promise<void> => {
    statusBar.text = (await license.isPro()) ? "$(key) RegexLab Pro" : "$(key) RegexLab Free";
    statusBar.tooltip = "RegexLab license status";
    statusBar.show();
  };
  void refreshStatusBar();
  void license.recheckStored().then(refreshStatusBar, refreshStatusBar);

  const promptUpgrade = async (reason: string): Promise<void> => {
    const purchase = await vscode.window.showWarningMessage(reason, "Buy Pro", "Enter License Key");
    if (purchase === "Buy Pro") {
      await vscode.commands.executeCommand("regexlab.openPurchasePage");
    } else if (purchase === "Enter License Key") {
      await vscode.commands.executeCommand("regexlab.activateLicense");
    }
  };

  const requirePro = async (feature: string): Promise<boolean> => {
    if (await license.isPro()) return true;
    await promptUpgrade(`${feature} is a Pro feature.`);
    return false;
  };

  const lastPattern = async (): Promise<string> =>
    (await context.globalState.get<string>("regexlab.lastPattern")) ?? "";
  const lastFlags = async (): Promise<string> =>
    (await context.globalState.get<string>("regexlab.lastFlags")) ?? "g";

  const promptPattern = async (editor: vscode.TextEditor): Promise<string | undefined> => {
    const selected = editor.selection && !editor.selection.isEmpty
      ? editor.document.getText(editor.selection)
      : "";
    const prefill = selected && !selected.includes("\n") ? selected : await lastPattern();
    const value = await vscode.window.showInputBox({
      title: "RegexLab",
      prompt: "Regular expression pattern",
      value: prefill,
      ignoreFocusOut: true,
      validateInput: (v) => (v.trim() ? undefined : "Pattern is required."),
    });
    if (value !== undefined) {
      await context.globalState.update("regexlab.lastPattern", value);
    }
    return value;
  };

  const promptFlags = async (): Promise<string | undefined> => {
    const value = await vscode.window.showInputBox({
      title: "RegexLab",
      prompt: "Flags (g i m s u y, can be empty)",
      value: await lastFlags(),
      ignoreFocusOut: true,
    });
    if (value !== undefined) {
      await context.globalState.update("regexlab.lastFlags", value);
    }
    return value;
  };

  const promptPatternAndFlags = async (
    editor: vscode.TextEditor
  ): Promise<{ pattern: string; flags: string } | undefined> => {
    const pattern = await promptPattern(editor);
    if (pattern === undefined) return undefined;
    const flags = await promptFlags();
    if (flags === undefined) return undefined;
    const validation = validatePattern(pattern, flags);
    if (!validation.ok) {
      void vscode.window.showErrorMessage(`Invalid regex /${pattern}/${flags}: ${validation.message}`);
      return undefined;
    }
    return { pattern, flags };
  };

  /** Text being searched: the selection when present, else the whole document. */
  const scopeOf = (editor: vscode.TextEditor): { text: string; range: vscode.Range; baseOffset: number } => {
    if (editor.selection && !editor.selection.isEmpty) {
      return {
        text: editor.document.getText(editor.selection),
        range: editor.selection,
        baseOffset: editor.document.offsetAt(editor.selection.start),
      };
    }
    const range = new vscode.Range(
      editor.document.positionAt(0),
      editor.document.positionAt(editor.document.getText().length)
    );
    return { text: editor.document.getText(), range, baseOffset: 0 };
  };

  context.subscriptions.push(
    vscode.commands.registerCommand("regexlab.testRegex", async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        void vscode.window.showErrorMessage("Open a file first.");
        return;
      }
      const got = await promptPatternAndFlags(editor);
      if (!got) return;
      const scope = scopeOf(editor);
      const result = findMatches(got.pattern, got.flags, scope.text);
      const ranges = result.matches
        .filter((m) => m.end > m.index)
        .map(
          (m) =>
            new vscode.Range(
              editor.document.positionAt(scope.baseOffset + m.index),
              editor.document.positionAt(scope.baseOffset + m.end)
            )
        );
      editor.setDecorations(decorationType, ranges);
      const doc = await vscode.workspace.openTextDocument({
        content: formatMatches(got.pattern, got.flags, result),
        language: "plaintext",
      });
      await vscode.window.showTextDocument(doc, { preview: true });
      void vscode.window.showInformationMessage(
        `${result.matches.length} match(es) highlighted. Run "RegexLab: Clear Highlights" to remove them.`
      );
    }),
    vscode.commands.registerCommand("regexlab.clearHighlights", async () => {
      const editor = vscode.window.activeTextEditor;
      if (editor) editor.setDecorations(decorationType, []);
    }),
    vscode.commands.registerCommand("regexlab.replaceAll", async () => {
      if (!(await requirePro("Replace All"))) return;
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        void vscode.window.showErrorMessage("Open a file first.");
        return;
      }
      const got = await promptPatternAndFlags(editor);
      if (!got) return;
      const replacement = await vscode.window.showInputBox({
        title: "RegexLab",
        prompt: "Replacement text ($1, $2, ... refer to capture groups)",
        ignoreFocusOut: true,
      });
      if (replacement === undefined) return;
      const scope = scopeOf(editor);
      const { text, count } = replaceAllText(scope.text, got.pattern, got.flags, replacement);
      await editor.edit((builder) => builder.replace(scope.range, text));
      void vscode.window.showInformationMessage(`Replaced ${count} match(es).`);
    }),
    vscode.commands.registerCommand("regexlab.generateSnippet", async () => {
      if (!(await requirePro("Code snippet generation"))) return;
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        void vscode.window.showErrorMessage("Open a file first.");
        return;
      }
      const got = await promptPatternAndFlags(editor);
      if (!got) return;
      const lang = await vscode.window.showQuickPick(
        [
          { label: "JavaScript", value: "javascript" as SnippetLanguage, language: "javascript" },
          { label: "Python", value: "python" as SnippetLanguage, language: "python" },
          { label: "Go", value: "go" as SnippetLanguage, language: "go" },
          { label: "Java", value: "java" as SnippetLanguage, language: "java" },
          { label: "C#", value: "csharp" as SnippetLanguage, language: "csharp" },
        ],
        { placeHolder: "Snippet language" }
      );
      if (!lang) return;
      const snippet = buildSnippet(got.pattern, got.flags, lang.value);
      const doc = await vscode.workspace.openTextDocument({ content: snippet, language: lang.language });
      await vscode.window.showTextDocument(doc, { preview: true });
    }),
    vscode.commands.registerCommand("regexlab.openPurchasePage", async () => {
      const url = vscode.workspace.getConfiguration("regexlab").get<string>("purchaseUrl", "").trim();
      if (!url) {
        void vscode.window.showWarningMessage(
          "The purchase URL is not configured yet. Set regexlab.purchaseUrl (see LAUNCH_CHECKLIST.md)."
        );
        return;
      }
      await vscode.env.openExternal(vscode.Uri.parse(url));
    }),
    vscode.commands.registerCommand("regexlab.activateLicense", async () => {
      const key = await vscode.window.showInputBox({
        title: "RegexLab Pro",
        prompt: "Paste the license key from your Gumroad receipt",
        password: true,
        ignoreFocusOut: true,
        validateInput: (value) => (value.trim() ? undefined : "License key is required."),
      });
      if (!key) return;
      const outcome = await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: "Verifying license on Gumroad...", cancellable: false },
        () => license.verify(key, true)
      );
      if (outcome.ok) {
        void vscode.window.showInformationMessage("RegexLab Pro is activated. Thank you!");
      } else {
        void vscode.window.showErrorMessage(`Activation failed: ${outcome.reason}`);
      }
      await refreshStatusBar();
    }),
    vscode.commands.registerCommand("regexlab.deactivateLicense", async () => {
      await license.deactivate();
      await refreshStatusBar();
      void vscode.window.showInformationMessage("License key removed from this installation.");
    }),
    vscode.commands.registerCommand("regexlab.showLicenseStatus", async () => {
      if (await license.isPro()) {
        const state = await license.getState();
        void vscode.window.showInformationMessage(
          `RegexLab Pro is active.${state ? ` Verified at ${state.verifiedAt}.` : ""}`
        );
      } else {
        await promptUpgrade("RegexLab is running in Free mode.");
      }
    })
  );
}

export function deactivate(): void {
  // Nothing to dispose manually; SecretStorage persists the license.
}
