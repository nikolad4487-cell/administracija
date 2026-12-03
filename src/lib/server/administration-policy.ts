// Mailbox accounts are not interactive administration identities. This never grants a role.
export function administrationIdentityAllowed(email:unknown){
 return typeof email!=='string'||email.trim().toLowerCase()!=='info@formapoint.online';
}
