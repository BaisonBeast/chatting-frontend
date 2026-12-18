import api from "./api";
import { API_ROUTES as routes } from "@/utils/ApiRoutes";
import type { User } from "@/store/useStore";

// Each visit gets fresh credentials. Never share a fixed demo password or
// store a guest's password, recovery code or simulator token in localStorage.
export async function startGuest() {
    const email = "guest-" + crypto.randomUUID() + "@example.invalid";
    const created = await api.post(routes.AUTH.REGISTER, {
        email, username: "Guest", password: crypto.randomUUID() + crypto.randomUUID(),
    });
    const guest: User = { ...created.data.data, guest: true };
    const as = (user: User) => ({headers: {Authorization: "Bearer " + user.token}});
    const partner: User = (await api.post(routes.AUTH.DEMO_USER, {email}, as(guest))).data.data;
    await api.post(routes.AUTH.UPDATE, {email:partner.email, username:"Test partner"}, as(partner));
    await api.post(routes.CHAT.INVITE_USER, {recipientEmail:partner.email}, as(guest));
    await api.post(routes.CHAT.ACCEPT_INVITE, {newUserEmail:email}, as(partner));
    await api.post(routes.GROUP.CREATE, {groupName:"Guest lounge", participants:[partner.email]}, as(guest));
    return guest;
}
