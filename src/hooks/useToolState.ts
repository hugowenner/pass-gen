"use client";

import { useState } from "react";

export function useToolState(initialInput = "") {
  const [input, setInput] = useState(initialInput);
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function reset() {
    setInput(initialInput);
    setOutput("");
    setLoading(false);
    setError("");
  }

  return {
    input,
    output,
    loading,
    error,
    setInput,
    setOutput,
    setLoading,
    setError,
    reset,
  };
}
