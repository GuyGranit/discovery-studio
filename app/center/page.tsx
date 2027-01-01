import { cookies } from "next/headers";
import { customerOverviews, customerSessionUrl } from "@/lib/pass";
import { ADMIN_SESSION_COOKIE, AI1_ADMIN_EMAIL, isAi1AdminSession } from "@/lib/admin";
import { activatePass, adminLogin, adminLogout } from "./actions";
import { CustomerLink } from "./CustomerLink";

// Guy's customer/pass list changes every time a pass is issued or a
// session runs — never prerender this page at build time.
export const dynamic = "force-dynamic";

function formatUsd(value: number): string {
  return `$${value.toFixed(4)}`;
}

export default async function CenterPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;

  if (!isAi1AdminSession(session)) {
    const { error } = await searchParams;
    return (
      <main>
        <h1>Center</h1>
        <p className="hint">Sign in with your AI1-Admin e-mail and the shared AI1-Admin password to open the console.</p>
        <section>
          <h2>AI1-Admin sign-in</h2>
          <form action={adminLogin}>
            <label>
              Email
              <input type="email" name="email" defaultValue={AI1_ADMIN_EMAIL} required />
            </label>
            <label>
              Password
              <input type="password" name="password" required />
            </label>
            <button type="submit">Sign in</button>
          </form>
          {error && <p role="alert">Wrong e-mail or password.</p>}
        </section>
      </main>
    );
  }

  const overviews = await customerOverviews();

  return (
    <main>
      <h1>Center</h1>

      <form action={adminLogout}>
        <button type="submit" className="secondary">
          Sign out
        </button>
      </form>

      <ol className="steps">
        <li>When a customer pays, fill in their name below and click &ldquo;Payment received — activate pass&rdquo; to issue their 3-session pass.</li>
        <li>Send the customer their one-time session link so they can start — no password on their side.</li>
        <li>Watch the table below for pass state, sessions remaining, and cost as they use it.</li>
      </ol>

      <section>
        <h2>Payment received — activate pass</h2>
        <form action={activatePass}>
          <label>
            Customer name
            <input type="text" name="name" required />
          </label>
          <label>
            Email (optional)
            <input type="email" name="email" />
          </label>
          <button type="submit">Payment received — activate pass</button>
        </form>
      </section>

      <section>
        <h2>Customers</h2>
        {overviews.length === 0 ? (
          <p>No customers yet. Activate a pass above once a payment comes in.</p>
        ) : (
        <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Customer</th>
              <th>Pass state</th>
              <th>Sessions remaining</th>
              <th>Days remaining</th>
              <th>Token budget remaining</th>
              <th>Cost to date</th>
              <th>Customer link</th>
            </tr>
          </thead>
          <tbody>
            {overviews.map(({ customer, passes, costToDateUsd }) =>
              passes.length === 0 ? (
                <tr key={customer.customerId}>
                  <td>{customer.name}</td>
                  <td colSpan={6}>no pass issued</td>
                </tr>
              ) : (
                passes.map((pass) => {
                  const url = customerSessionUrl(pass.token);
                  return (
                    <tr key={pass.passId}>
                      <td>{customer.name}</td>
                      <td>{pass.state}</td>
                      <td>
                        {pass.sessionsRemaining} / {pass.sessionsTotal}
                      </td>
                      <td>{pass.remainingDays}</td>
                      <td>
                        {pass.tokenBudgetRemaining} / {pass.tokenBudget}
                      </td>
                      <td>{formatUsd(costToDateUsd)}</td>
                      <td>
                        {url ? (
                          <CustomerLink url={url} customerName={customer.name} email={customer.email} />
                        ) : (
                          "APP_HOSTNAME not set"
                        )}
                      </td>
                    </tr>
                  );
                })
              ),
            )}
          </tbody>
        </table>
        </div>
        )}
      </section>
    </main>
  );
}
