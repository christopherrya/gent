# Security Architecture

Deskgent follows Electron security best practices, similar to hyperlink.ai's approach.

## Security Principles

### 1. **Context Isolation** ✓
- `contextIsolation: true` - Renderer process runs in isolated context
- Prevents renderer from accessing Node.js APIs directly
- All OS access must go through IPC

### 2. **No Node Integration** ✓
- `nodeIntegration: false` - Renderer cannot use `require()` or `process`
- Prevents arbitrary code execution from web content
- Forces all system access through controlled IPC channels

### 3. **Minimal IPC Surface Area**
- Only expose specific, necessary APIs via `contextBridge`
- Each IPC handler is explicit and type-safe
- No wildcard or dynamic access patterns

### 4. **Read-Only System Access**
- System information handlers return sanitized, read-only data
- No system modifications possible from renderer
- Date/time access returns formatted strings only, not raw OS calls

### 5. **Type Safety**
- All IPC interfaces are TypeScript-typed
- Prevents injection attacks through type checking
- Explicit interfaces for all system data

## System Information Access

### Secure Pattern

```typescript
// Main Process (src/main/system-info.ts)
export class SystemInfoService {
  getDateTime(): SystemDateTime {
    // Sanitized, formatted data only
    return {
      date: "2025-11-13",      // ISO 8601 format
      time: "17:52:30",        // 24-hour format
      timezone: "America/Los_Angeles",
      timestamp: 1734141150000,
      dayOfWeek: "Thursday"
    };
  }
}

// IPC Handler (src/main/main.ts)
ipcMain.handle('deskgent:system:datetime', async () => {
  return systemInfo.getDateTime(); // Read-only, sanitized
});

// Preload Bridge (src/main/preload.ts)
contextBridge.exposeInMainWorld('deskgentAPI', {
  system: {
    getDateTime: () => ipcRenderer.invoke('deskgent:system:datetime')
  }
});
```

### What's Protected

✅ **Safe:**
- Reading system date/time (formatted strings)
- Reading platform info (sanitized)
- All data is read-only

❌ **Not Exposed:**
- Raw OS file system access
- Process execution
- System modifications
- Environment variables
- Network interfaces
- Hardware details

## Adding New System Capabilities

When adding new system access:

1. **Create a service class** in `src/main/` (e.g., `system-info.ts`)
2. **Return only sanitized data** - no raw OS objects
3. **Add explicit IPC handler** with type-safe interface
4. **Expose via contextBridge** in `preload.ts`
5. **Type the renderer interface** in `App.tsx`

### Example: Adding File Reading (Future)

```typescript
// ❌ BAD - Don't expose raw file system
contextBridge.exposeInMainWorld('fs', require('fs'));

// ✅ GOOD - Expose only safe, controlled access
ipcMain.handle('deskgent:file:read', async (_event, path: string) => {
  // Validate path
  if (!isValidPath(path)) throw new Error('Invalid path');
  // Return sanitized content only
  return sanitizeFileContent(fs.readFileSync(path));
});
```

## References

- [Electron Security Guide](https://www.electronjs.org/docs/latest/tutorial/security)
- [Context Isolation](https://www.electronjs.org/docs/latest/tutorial/context-isolation)
- [IPC Best Practices](https://www.electronjs.org/docs/latest/tutorial/ipc)

