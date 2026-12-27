//go:build js && wasm

package main

import (
	"bytes"
	"context"
	"encoding/json"
	"net/url"
	"syscall/js"
)

func main() {
	studio := js.Global().Get("Object").New()
	studio.Set("forecast", js.FuncOf(func(_ js.Value, args []js.Value) any {
		f, err := url.ParseQuery(args[0].String())
		if err != nil {
			return ""
		}
		out := forecast(f)
		out.Revision = f.Get("revision")
		var buf bytes.Buffer
		if err := answer(out).Render(context.Background(), &buf); err != nil {
			return ""
		}
		return buf.String()
	}))
	studio.Set("parse", js.FuncOf(func(_ js.Value, args []js.Value) any {
		raw := make([]byte, args[0].Length())
		js.CopyBytesToGo(raw, args[0])
		deals, err := parseUpload(raw, args[1].String())
		if err != nil {
			return err.Error()
		}
		data, _ := json.Marshal(deals)
		return string(data)
	}))
	js.Global().Set("studio", studio)
	select {}
}
