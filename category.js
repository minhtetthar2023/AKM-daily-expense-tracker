(function () {
  const db = () => firebase.firestore();

  window.category = {
    addCategory: async (userId, name) => {
      const res = await db().collection("categories").add({ userId, name });
      return res.id;
    },
    getCategories: async (userId) => {
      const snap = await db().collection("categories").where("userId", "==", userId).get();
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    },
    updateCategory: async (categoryId, newName) => {
      await db().collection("categories").doc(categoryId).update({ name: newName });
    },
    deleteCategory: async (categoryId) => {
      await db().collection("categories").doc(categoryId).delete();
    }
  };
})();