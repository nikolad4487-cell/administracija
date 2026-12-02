Source: https://github.com/nikolad4487-cell/formapoint
Revision: 252917dadc3cd572aa2d1ae794aa0c1950e014d6
Imported under the user’s explicit instruction to move the complete administration into AdmiNova. Original repository remains unchanged. Adaptations: same-origin server session bridge, HashRouter, polling messages, deferred automatic mailbox provisioning, isolated asset paths. No source business-rule rewrite.

The integration entry mounts only administrator routes, retaining shared source components as dependencies. Customer/public routes are not mounted. The new-service route explicitly uses a blank form when no id is present. HTML slug patterns escape the hyphen for modern browser Unicode-set validation. Unused public/auth/cart page modules are omitted. Original business APIs, SQL, prices and payment calculations are unchanged.
