import { useState } from 'preact/hooks';

interface JsonTreeProps {
  data: unknown;
  name?: string;
  depth?: number;
}

export function JsonTree({ data, name, depth = 0 }: JsonTreeProps) {
  const [open, setOpen] = useState(depth < 2);

  if (data === null) {
    return (
      <div>
        {name !== undefined && <span class="json-key">"{name}": </span>}
        <span class="json-null">null</span>
      </div>
    );
  }

  if (typeof data === 'string') {
    return (
      <div>
        {name !== undefined && <span class="json-key">"{name}": </span>}
        <span class="json-string">"{data}"</span>
      </div>
    );
  }

  if (typeof data === 'number') {
    return (
      <div>
        {name !== undefined && <span class="json-key">"{name}": </span>}
        <span class="json-number">{String(data)}</span>
      </div>
    );
  }

  if (typeof data === 'boolean') {
    return (
      <div>
        {name !== undefined && <span class="json-key">"{name}": </span>}
        <span class="json-boolean">{String(data)}</span>
      </div>
    );
  }

  if (Array.isArray(data)) {
    return (
      <div>
        <button
          type="button"
          class="chip-toggle"
          style={{ padding: '2px 8px', marginBottom: '2px' }}
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
        >
          {open ? '▾' : '▸'} {name !== undefined ? `"${name}": ` : ''}Array [{data.length}]
        </button>
        {open && (
          <div class="json-node-branch">
            {data.map((item, idx) => (
              <JsonTree key={idx} name={String(idx)} data={item} depth={depth + 1} />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (typeof data === 'object') {
    const entries = Object.entries(data as Record<string, unknown>);
    return (
      <div>
        <button
          type="button"
          class="chip-toggle"
          style={{ padding: '2px 8px', marginBottom: '2px' }}
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
        >
          {open ? '▾' : '▸'} {name !== undefined ? `"${name}": ` : ''}Object {'{'}
          {entries.length}
          {'}'}
        </button>
        {open && (
          <div class="json-node-branch">
            {entries.map(([key, value]) => (
              <JsonTree key={key} name={key} data={value} depth={depth + 1} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return <div>{String(data)}</div>;
}
