/** Issued personal coupons. Service role only; see the Supabase migration. */

export function createMemoryCouponStore() {
  const rows = [];
  return {
    rows,
    async findLatest(customerKey) {
      for (let i = rows.length - 1; i >= 0; i -= 1) {
        if (rows[i].customer_key === customerKey) return rows[i];
      }
      return null;
    },
    async findLatestIssued(customerKey) {
      for (let i = rows.length - 1; i >= 0; i -= 1) {
        if (rows[i].customer_key === customerKey && rows[i].decision === 'issued') return rows[i];
      }
      return null;
    },
    async findByCode(code) {
      for (let i = rows.length - 1; i >= 0; i -= 1) {
        if (rows[i].code === code && rows[i].decision === 'issued') return rows[i];
      }
      return null;
    },
    async countIssued(campaignId) {
      return rows.filter((row) => row.decision === 'issued' && row.campaign_id === campaignId).length;
    },
    async insert(row) {
      const saved = {
        ...row,
        id: row.id || `mem-${rows.length + 1}`,
        created_at: row.created_at || new Date().toISOString(),
      };
      rows.push(saved);
      return saved;
    },
  };
}

function remoteStore(supabase, table) {
  async function unwrap(query) {
    const { data, error, count } = await query;
    if (error) throw new Error(error.message);
    return { data, count };
  }

  return {
    async findLatest(customerKey) {
      const { data } = await unwrap(
        supabase
          .from(table)
          .select('*')
          .eq('customer_key', customerKey)
          .order('created_at', { ascending: false })
          .limit(1)
      );
      return data?.[0] || null;
    },
    async findLatestIssued(customerKey) {
      const { data } = await unwrap(
        supabase
          .from(table)
          .select('*')
          .eq('customer_key', customerKey)
          .eq('decision', 'issued')
          .order('created_at', { ascending: false })
          .limit(1)
      );
      return data?.[0] || null;
    },
    async findByCode(code) {
      const { data } = await unwrap(
        supabase
          .from(table)
          .select('*')
          .eq('code', code)
          .eq('decision', 'issued')
          .order('created_at', { ascending: false })
          .limit(1)
      );
      return data?.[0] || null;
    },
    async countIssued(campaignId) {
      const { count } = await unwrap(
        supabase
          .from(table)
          .select('id', { count: 'exact', head: true })
          .eq('decision', 'issued')
          .eq('campaign_id', campaignId)
      );
      return count || 0;
    },
    async insert(row) {
      const { data } = await unwrap(supabase.from(table).insert(row).select('*'));
      return data?.[0] || row;
    },
  };
}

function missingCouponTable(error) {
  return /does not exist|schema cache|could not find the table/i.test(String(error?.message || error));
}

/**
 * Prefer Supabase. If the coupons table is not migrated yet, keep issuing
 * inside this process so a restart is the only way to forget a code.
 * Other database errors are thrown so a blip does not silently drop the log.
 */
export function createSupabaseCouponStore(supabase, { table = 'klumit_whatsapp_coupons' } = {}) {
  const memory = createMemoryCouponStore();
  let memoryOnly = false;
  const remote = remoteStore(supabase, table);

  return new Proxy(memory, {
    get(_target, prop) {
      if (prop === 'rows') return memoryOnly ? memory.rows : undefined;
      const value = memory[prop];
      if (typeof value !== 'function') return value;
      return async (...args) => {
        if (memoryOnly) return memory[prop](...args);
        try {
          return await remote[prop](...args);
        } catch (error) {
          if (!missingCouponTable(error)) throw error;
          console.error('coupon table missing, using memory for this process:', error?.message || error);
          memoryOnly = true;
          return memory[prop](...args);
        }
      };
    },
  });
}
