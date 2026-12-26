import { sql, type SQL } from "drizzle-orm";
import { COUNTRY_LIST, getCountryConfig } from "./countries";

/** The store's IANA time zone, resolved inside the query to avoid another round trip. */
export function storeTimeZoneSql(storeId: string): SQL {
  const cases = sql.join(
    COUNTRY_LIST.map((c) => sql`when ${c.code} then ${c.timeZone}`),
    sql` `,
  );
  return sql`(select case pais ${cases} else ${getCountryConfig().timeZone} end from tiendas where id = ${storeId})`;
}
