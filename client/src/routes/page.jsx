// Loads a page's code when it is first opened, so officers never download the administrator panel.
const page = (load, props) => ({
  lazy: async () => {
    const { default: Page } = await load();
    return { element: <Page {...props} /> };
  },
});

export default page;
