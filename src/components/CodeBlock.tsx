'use client';

import { useState } from 'react';
import Prism from 'prismjs';
import 'prismjs/components/prism-javascript';
import { useEffect } from 'react';

interface CodeBlockProps {
  code: string;
  language?: 'javascript' | 'html' | 'json';
  showLineNumbers?: boolean;
}

export function CodeBlock({ code, language = 'javascript', showLineNumbers = false }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    Prism.highlightAll();
  }, [code]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <div className="relative group">
      <button
        onClick={handleCopy}
        className="absolute top-2 right-2 px-3 py-1 bg-gray-700 hover:bg-gray-600 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity z-10"
      >
        {copied ? 'Copied!' : 'Copy'}
      </button>
      
      <pre className={`${showLineNumbers ? 'line-numbers' : ''} !mt-0 !mb-0`}>
        <code className={`language-${language}`}>
          {code}
        </code>
      </pre>
    </div>
  );
}

