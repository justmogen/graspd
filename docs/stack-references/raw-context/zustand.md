Title: Zustand — State Management Reference

Source: https://github.com/pmndrs/zustand / https://zustand.docs.pmnd.rs

---

## Creating a Store

```ts
import { create } from 'zustand';

interface BearState {
  bears: number;
  increase: () => void;
  reset: () => void;
}

const useBearStore = create<BearState>((set) => ({
  bears: 0,
  increase: () => set((state) => ({ bears: state.bears + 1 })),
  reset: () => set({ bears: 0 }),
}));
```

## Reading State in Components

```tsx
// Subscribe to a slice — component only re-renders when `bears` changes
const bears = useBearStore((state) => state.bears);

// Multiple slices with useShallow (prevents re-render on object identity changes)
import { useShallow } from 'zustand/shallow';
const { bears, increase } = useBearStore(
  useShallow((s) => ({ bears: s.bears, increase: s.increase })),
);
```

## Calling Actions Outside Components

```ts
const increase = useBearStore.getState().increase;
increase();

// Or via the store reference directly
useBearStore.setState({ bears: 5 });
```

## Reading State Outside Components (get)

The `get` function is available in the create callback:

```ts
const useStore = create<State>((set, get) => ({
  data: [],
  process: () => {
    const current = get().data; // always fresh snapshot
    set({ data: [...current, 'new'] });
  },
}));
```

## Subscriptions (Outside React)

```ts
const unsub = useBearStore.subscribe(
  (state) => state.bears,
  (bears) => console.log('bears changed:', bears),
);
// later: unsub()
```

## Middleware

### devtools

```ts
import { devtools } from 'zustand/middleware';
const useStore = create<State>()(devtools((set) => ({ ... }), { name: 'MyStore' }));
```

### persist

```ts
import { persist } from 'zustand/middleware';
const useStore = create<State>()(
  persist(
    (set) => ({ count: 0, inc: () => set((s) => ({ count: s.count + 1 })) }),
    { name: 'bear-storage' }, // key in localStorage
  ),
);
```

### immer

```ts
import { immer } from 'zustand/middleware/immer';
const useStore = create<State>()(
  immer((set) => ({
    nested: { value: 0 },
    inc: () =>
      set((state) => {
        state.nested.value++;
      }),
  })),
);
```

## Resetting Store State

```ts
const initialState = { bears: 0 };
const useStore = create<State>((set) => ({
  ...initialState,
  reset: () => set(initialState),
}));
```

## Async Actions

```ts
const useStore = create<State>((set) => ({
  data: null,
  fetch: async (id: string) => {
    const res = await api.get(id);
    set({ data: res.data });
  },
}));
```

## Slices Pattern (large stores)

```ts
// bearSlice.ts
export const createBearSlice = (set) => ({
  bears: 0,
  addBear: () => set((state) => ({ bears: state.bears + 1 })),
});

// fishSlice.ts
export const createFishSlice = (set) => ({
  fishes: 0,
  addFish: () => set((state) => ({ fishes: state.fishes + 1 })),
});

// store.ts
const useBoundStore = create<BearSlice & FishSlice>()((...a) => ({
  ...createBearSlice(...a),
  ...createFishSlice(...a),
}));
```

## Common Patterns Used in This Codebase

- `useShallow` from `zustand/shallow` — used in multi-key selector to prevent excess renders
- `get().field` inside actions — reads fresh state to avoid stale closure bugs
- Module-level Map cache (`messageCache`) in tutoring-store for session message LRU caching
- Cross-store reads via `otherStore.getState()` — acceptable but use sparingly
