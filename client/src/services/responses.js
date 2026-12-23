// Unwrap the API envelope: { data } for one result, { items, meta } for a list.
export const toData = ({ data: body }) => body.data;
export const toPage = ({ data: body }) => ({ items: body.data, meta: body.meta });
