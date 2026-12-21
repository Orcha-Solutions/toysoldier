"use client";

import React, { useEffect, useRef } from "react";
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Heading3,
  RemoveFormatting,
} from "lucide-react";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = "Write a detailed product description...",
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (el.innerHTML !== value) {
      el.innerHTML = value;
    }
  }, [value]);

  const exec = (command: string, arg?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, arg);
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  return (
    <div className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 focus-within:border-red-500">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-zinc-800 bg-[#0d0d11] px-2.5 py-2">
        <button
          type="button"
          onClick={() => exec("bold")}
          title="Bold"
          className="rounded p-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-white cursor-pointer"
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => exec("italic")}
          title="Italic"
          className="rounded p-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-white cursor-pointer"
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => exec("underline")}
          title="Underline"
          className="rounded p-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-white cursor-pointer"
        >
          <Underline className="h-3.5 w-3.5" />
        </button>

        <span className="mx-1 h-4 w-px bg-zinc-800" />

        <button
          type="button"
          onClick={() => exec("formatBlock", "<h3>")}
          title="Section Heading"
          className="rounded p-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-white cursor-pointer"
        >
          <Heading3 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => exec("insertUnorderedList")}
          title="Bullet List"
          className="rounded p-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-white cursor-pointer"
        >
          <List className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => exec("insertOrderedList")}
          title="Numbered List"
          className="rounded p-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-white cursor-pointer"
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </button>

        <span className="mx-1 h-4 w-px bg-zinc-800" />

        <button
          type="button"
          onClick={() => exec("removeFormat")}
          title="Clear Formatting"
          className="rounded p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white cursor-pointer"
        >
          <RemoveFormatting className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Editable Area */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={(e) => onChange((e.target as HTMLDivElement).innerHTML)}
        className="min-h-[150px] px-3.5 py-3 text-sm leading-relaxed text-white focus:outline-none [&_h3]:text-base [&_h3]:font-bold [&_h3]:mt-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2 empty:before:content-[attr(data-placeholder)] empty:before:text-zinc-600"
      />
    </div>
  );
}
