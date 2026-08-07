export const additionalRoutes = `
  // --- Inbound Transactions (Barang Masuk) ---
  app.get('/api/inbound', async (req, res) => {
    try {
      const result = await db.all(sql\`
        SELECT t.*, i.name as itemName, c.name as categoryName
        FROM inbound_transactions t
        LEFT JOIN items i ON t.item_id = i.id
        LEFT JOIN categories c ON i.category_id = c.id
        ORDER BY t.date DESC
      \`);
      res.json(result);
    } catch (error: any) { res.status(500).json({ error: error.message }); }
  });

  app.post('/api/inbound', async (req, res) => {
    try {
      const { date, itemId, quantity, supplier, unitPrice, notes } = req.body;
      const countRes = await db.select({ count: sql<number>\`count(*)\` }).from(inbound_transactions);
      const txNumber = "IN-" + String((countRes[0]?.count || 0) + 1).padStart(5, '0');
      
      const parsedQty = parseInt(quantity);
      const parsedPrice = parseFloat(unitPrice || 0);
      const totalPrice = parsedQty * parsedPrice;

      const result = await db.insert(inbound_transactions).values({
        txNumber, date, itemId: parseInt(itemId), quantity: parsedQty, supplier, 
        unitPrice: parsedPrice, totalPrice, notes, createdAt: new Date().toISOString()
      }).returning();

      await db.update(items).set({ stock: sql\`stock + \${parsedQty}\` }).where(eq(items.id, parseInt(itemId)));
      res.json(result[0]);
    } catch (error: any) { res.status(500).json({ error: error.message }); }
  });

  // --- Outbound Transactions (Barang Keluar) ---
  app.get('/api/outbound', async (req, res) => {
    try {
      const result = await db.all(sql\`
        SELECT t.*, i.name as itemName, c.name as categoryName
        FROM outbound_transactions t
        LEFT JOIN items i ON t.item_id = i.id
        LEFT JOIN categories c ON i.category_id = c.id
        ORDER BY t.date DESC
      \`);
      res.json(result);
    } catch (error: any) { res.status(500).json({ error: error.message }); }
  });

  app.post('/api/outbound', async (req, res) => {
    try {
      const { date, itemId, quantity, takerName, room, purpose, notes } = req.body;
      const parsedQty = parseInt(quantity);

      const item = await db.select().from(items).where(eq(items.id, parseInt(itemId))).limit(1);
      if (!item.length || item[0].stock < parsedQty) {
        return res.status(400).json({ error: 'Stok tidak mencukupi. Jumlah yang diminta melebihi stok tersedia.' });
      }

      const countRes = await db.select({ count: sql<number>\`count(*)\` }).from(outbound_transactions);
      const txNumber = "OUT-" + String((countRes[0]?.count || 0) + 1).padStart(5, '0');

      const result = await db.insert(outbound_transactions).values({
        txNumber, date, itemId: parseInt(itemId), quantity: parsedQty, takerName, room, purpose, notes, createdAt: new Date().toISOString()
      }).returning();

      await db.update(items).set({ stock: sql\`stock - \${parsedQty}\` }).where(eq(items.id, parseInt(itemId)));
      res.json(result[0]);
    } catch (error: any) { res.status(500).json({ error: error.message }); }
  });

  // --- Reports (Audit Log & Dashboard Analytics) ---
  app.get('/api/reports/audit', async (req, res) => {
    try {
      // Combine inbound, outbound, borrowings into a single audit log view
      const result = await db.all(sql\`
        SELECT txNumber, date, 'Barang Masuk' as type, i.name as itemName, quantity, supplier as person, '' as room, notes, t.created_at
        FROM inbound_transactions t LEFT JOIN items i ON t.item_id = i.id
        UNION ALL
        SELECT txNumber, date, 'Barang Keluar' as type, i.name as itemName, quantity, taker_name as person, room, notes, t.created_at
        FROM outbound_transactions t LEFT JOIN items i ON t.item_id = i.id
        UNION ALL
        SELECT tx_number as txNumber, borrow_date as date, 'Peminjaman' as type, i.name as itemName, quantity, borrower_name as person, room, notes, '' as created_at
        FROM borrowings b LEFT JOIN items i ON b.item_id = i.id
        ORDER BY date DESC, created_at DESC
      \`);
      res.json(result);
    } catch (error: any) { res.status(500).json({ error: error.message }); }
  });
`;
