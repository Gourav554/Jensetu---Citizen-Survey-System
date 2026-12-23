// Removes internal fields from API output. Only Mongoose's default version key is internal:
// a model that names its own, such as Household's `revision`, means it to be seen.
// (The versionKey option is no use here: it would also strip the versions of populated records.)
export default function cleanJson(schema, { hide = [] } = {}) {
  schema.set('toJSON', {
    virtuals: true,
    transform(_doc, output) {
      delete output.id;
      delete output.__v;
      for (const field of hide) delete output[field];
      return output;
    },
  });
}
