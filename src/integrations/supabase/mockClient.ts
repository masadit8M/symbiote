import { createClient } from '@supabase/supabase-js';

// Helper to get data from local storage
const getDb = () => {
    const db = localStorage.getItem('mock_supabase_db');
    return db ? JSON.parse(db) : {
        profiles: [],
        study_sessions: [],
        messages: [],
        private_messages: [],
        timeline_posts: [],
        payment_transactions: [],
        reviews: []
    };
};

// Helper to save data to local storage
const saveDb = (data: any) => {
    localStorage.setItem('mock_supabase_db', JSON.stringify(data));
};

// Mock User
const MOCK_USER = {
    id: 'mock-user-id-123',
    email: 'demo@student.edu',
    user_metadata: {
        full_name: 'Demo Student'
    }
};

const MOCK_SESSION = {
    access_token: 'mock-access-token',
    refresh_token: 'mock-refresh-token',
    expires_in: 3600,
    token_type: 'bearer',
    user: MOCK_USER
};

// Mock Query Builder
class MockQueryBuilder {
    table: string;
    filters: any[];
    orders: any[];
    limitVal: number | null;
    singleVal: boolean;

    constructor(table: string) {
        this.table = table;
        this.filters = [];
        this.orders = [];
        this.limitVal = null;
        this.singleVal = false;
    }

    select(columns = '*') {
        return this;
    }

    eq(column: string, value: any) {
        this.filters.push({ type: 'eq', column, value });
        return this;
    }

    neq(column: string, value: any) {
        this.filters.push({ type: 'neq', column, value });
        return this;
    }

    in(column: string, values: any[]) {
        this.filters.push({ type: 'in', column, value: values });
        return this;
    }

    itemsIn(column: string, values: any[]) {
        return this.in(column, values);
    }

    order(column: string, { ascending = true } = {}) {
        this.orders.push({ column, ascending });
        return this;
    }

    limit(count: number) {
        this.limitVal = count;
        return this;
    }

    single() {
        this.singleVal = true;
        return this;
    }

    maybeSingle() {
        this.singleVal = true; // functionally similar for mock
        return this;
    }

    async then(resolve: any, reject: any) {
        // Execute query
        const db = getDb();
        let rows = db[this.table] || [];

        // Apply filters
        for (const filter of this.filters) {
            if (filter.type === 'eq') {
                rows = rows.filter((r: any) => r[filter.column] === filter.value);
            } else if (filter.type === 'neq') {
                rows = rows.filter((r: any) => r[filter.column] !== filter.value);
            } else if (filter.type === 'in') {
                rows = rows.filter((r: any) => filter.value.includes(r[filter.column]));
            }
        }

        // Apply sorting
        for (const order of this.orders) {
            rows.sort((a: any, b: any) => {
                if (a[order.column] < b[order.column]) return order.ascending ? -1 : 1;
                if (a[order.column] > b[order.column]) return order.ascending ? 1 : -1;
                return 0;
            });
        }

        // Apply limit
        if (this.limitVal !== null) {
            rows = rows.slice(0, this.limitVal);
        }

        let data = rows;
        let error = null;

        if (this.singleVal) {
            if (rows.length === 0) {
                data = null;
                // Real supabase returns error for .single() if not found, but .maybeSingle() returns null
                // We'll behave leniently for now
            } else {
                data = rows[0];
            }
        }

        resolve({ data, error });
    }

    async insert(rowOrRows: any) {
        const db = getDb();
        if (!db[this.table]) db[this.table] = [];

        const rows = Array.isArray(rowOrRows) ? rowOrRows : [rowOrRows];
        const newRows = rows.map((r: any) => ({
            id: crypto.randomUUID(),
            created_at: new Date().toISOString(),
            ...r
        }));

        db[this.table].push(...newRows);
        saveDb(db);

        return { data: newRows, error: null };
    }

    async update(updates: any) {
        // This is tricky because update usually comes after eq, but in method chaining it's different.
        // Standard usage: supabase.from('x').update(data).eq('id', 1)
        // Our class structure handles chain differently. 
        // We need to return an object that captures the updates and THEN allows filtering.

        // PROPER ARCHITECTURE:
        // .update() returns a filter builder that executes the update on .then()

        const builder = new MockFilterBuilder(this.table, 'update', updates);
        return builder;
    }

    async upsert(rowOrRows: any, { onConflict }: { onConflict?: string } = {}) {
        const db = getDb();
        if (!db[this.table]) db[this.table] = [];

        const rows = Array.isArray(rowOrRows) ? rowOrRows : [rowOrRows];

        rows.forEach((newRow: any) => {
            let existingIndex = -1;
            if (onConflict) {
                // very basic conflict resolution on a single column
                existingIndex = db[this.table].findIndex((r: any) => r[onConflict] === newRow[onConflict]);
            } else if (newRow.id) {
                existingIndex = db[this.table].findIndex((r: any) => r.id === newRow.id);
            }

            if (existingIndex >= 0) {
                db[this.table][existingIndex] = { ...db[this.table][existingIndex], ...newRow };
            } else {
                db[this.table].push({
                    id: newRow.id || crypto.randomUUID(),
                    created_at: new Date().toISOString(),
                    ...newRow
                });
            }
        });

        saveDb(db);
        return { data: rows, error: null };
    }

    async delete() {
        // similar to update, returns filter builder
        return new MockFilterBuilder(this.table, 'delete', null);
    }
}

class MockFilterBuilder {
    table: string;
    operation: 'update' | 'delete';
    payload: any;
    filters: any[];

    constructor(table: string, operation: 'update' | 'delete', payload: any) {
        this.table = table;
        this.operation = operation;
        this.payload = payload;
        this.filters = [];
    }

    eq(column: string, value: any) {
        this.filters.push({ type: 'eq', column, value });
        return this;
    }

    in(column: string, values: any[]) {
        this.filters.push({ type: 'in', column, value: values });
        return this;
    }

    async then(resolve: any, reject: any) {
        const db = getDb();
        if (!db[this.table]) db[this.table] = [];
        let rows = db[this.table];

        // Find indices to modify
        const indicesToModify: number[] = [];

        rows.forEach((row: any, index: number) => {
            let match = true;
            for (const filter of this.filters) {
                if (filter.type === 'eq' && row[filter.column] !== filter.value) match = false;
                if (filter.type === 'in' && !filter.value.includes(row[filter.column])) match = false;
            }
            if (match) indicesToModify.push(index);
        });

        if (this.operation === 'update') {
            indicesToModify.forEach(index => {
                rows[index] = { ...rows[index], ...this.payload };
            });
        } else if (this.operation === 'delete') {
            // Remove in reverse order to preserve indices of earlier items
            for (let i = indicesToModify.length - 1; i >= 0; i--) {
                rows.splice(indicesToModify[i], 1);
            }
        }

        saveDb(db);
        resolve({ data: null, error: null });
    }
}

// Ensure mock user exists in profiles on boot
const ensureMockProfile = () => {
    const db = getDb();
    if (!db.profiles) db.profiles = [];
    const exists = db.profiles.find((p: any) => p.id === MOCK_USER.id);
    if (!exists) {
        db.profiles.push({
            id: MOCK_USER.id,
            email: MOCK_USER.email,
            full_name: MOCK_USER.user_metadata.full_name,
            major: 'Computer Science',
            university: 'Mock University',
            created_at: new Date().toISOString()
        });
        saveDb(db);
    }
}

export const mockSupabase = {
    from: (table: string) => new MockQueryBuilder(table),

    auth: {
        _listeners: [] as ((event: string, session: any) => void)[],

        getSession: async () => {
            // If we have a stored session in memory/localstorage context, return it.
            // For now, we simulate being logged in by default unless explicit signout.
            const isSignedOut = localStorage.getItem('mock_is_signed_out') === 'true';
            if (isSignedOut) return { data: { session: null }, error: null };

            // Auto-login logic
            ensureMockProfile();
            return { data: { session: MOCK_SESSION }, error: null };
        },
        getUser: async () => {
            const isSignedOut = localStorage.getItem('mock_is_signed_out') === 'true';
            if (isSignedOut) return { data: { user: null }, error: null };
            return { data: { user: MOCK_USER }, error: null };
        },
        onAuthStateChange: (callback: any) => {
            // Register listener
            mockSupabase.auth._listeners.push(callback);

            // Check initial state
            const isSignedOut = localStorage.getItem('mock_is_signed_out') === 'true';
            if (!isSignedOut) {
                callback('SIGNED_IN', MOCK_SESSION);
            } else {
                callback('SIGNED_OUT', null);
            }

            return {
                data: {
                    subscription: {
                        unsubscribe: () => {
                            const index = mockSupabase.auth._listeners.indexOf(callback);
                            if (index > -1) mockSupabase.auth._listeners.splice(index, 1);
                        }
                    }
                }
            };
        },
        signUp: async ({ email, password, options }: any) => {
            localStorage.removeItem('mock_is_signed_out');
            ensureMockProfile();
            // Notify listeners
            mockSupabase.auth._listeners.forEach(cb => cb('SIGNED_IN', MOCK_SESSION));
            return { data: { user: MOCK_USER, session: MOCK_SESSION }, error: null };
        },
        signInWithPassword: async () => {
            localStorage.removeItem('mock_is_signed_out');
            ensureMockProfile();
            // Notify listeners
            mockSupabase.auth._listeners.forEach(cb => cb('SIGNED_IN', MOCK_SESSION));
            return { data: { user: MOCK_USER, session: MOCK_SESSION }, error: null };
        },
        signInWithOAuth: async () => {
            localStorage.removeItem('mock_is_signed_out');
            ensureMockProfile();
            // Notify listeners immediately
            mockSupabase.auth._listeners.forEach(cb => cb('SIGNED_IN', MOCK_SESSION));
            // Navigate to onboarding after a short delay to allow state to update
            setTimeout(() => {
                window.location.href = '/onboarding';
            }, 100);
            return { data: { url: window.location.origin }, error: null };
        },
        signOut: async () => {
            localStorage.setItem('mock_is_signed_out', 'true');
            // Notify listeners
            mockSupabase.auth._listeners.forEach(cb => cb('SIGNED_OUT', null));
            return { error: null };
        }
    },

    storage: {
        from: (bucket: string) => ({
            upload: async (path: string, file: any) => {
                console.log('Mock upload:', path);
                return { data: { path }, error: null };
            },
            getPublicUrl: (path: string) => {
                // Return a placeholder image
                return { data: { publicUrl: 'https://placehold.co/400' } };
            }
        })
    },

    channel: (name: string) => ({
        on: () => ({ subscribe: () => { } }),
        subscribe: () => { }
    }),

    removeChannel: () => { },

    functions: {
        invoke: async (name: string, { body }: any) => {
            console.log('Mock function invoke:', name, body);
            return { data: {}, error: null };
        }
    }
};
