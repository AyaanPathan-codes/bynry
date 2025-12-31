router.get('/api/companies/:companyId/alerts/low-stock', async (req, res) => {
  const { companyId } = req.params;

  try {
    // Fetch inventory across all warehouses of the company,
    // along with product and supplier details needed for alerts
    const inventories = await Inventory.findAll({
      include: [
        {
          model: Product,
          include: [Supplier]
        },
        {
          model: Warehouse,
          where: { companyId }
        }
      ]
    });

    const alerts = [];

    for (let inv of inventories) {
      const product = inv.Product;

      // Consider only products with recent sales (last 30 days)
      const recentSales = await InventoryMovement.sum('quantity', {
        where: {
          productId: product.id,
          createdAt: {
            [Op.gte]: moment().subtract(30, 'days').toDate()
          },
          quantity: { [Op.lt]: 0 } // sales reduce inventory
        }
      });

      if (!recentSales) continue;

      const threshold = product.lowStockThreshold;
      if (inv.quantity >= threshold) continue;

      // Approximate daily usage to estimate stock-out time
      const dailyUsage = Math.abs(recentSales) / 30;
      const daysUntilStockout = dailyUsage
        ? Math.floor(inv.quantity / dailyUsage)
        : null;

      // Assuming first supplier as primary supplier
      const supplier = product.Suppliers?.[0];

      alerts.push({
        product_id: product.id,
        product_name: product.name,
        sku: product.sku,
        warehouse_id: inv.Warehouse.id,
        warehouse_name: inv.Warehouse.name,
        current_stock: inv.quantity,
        threshold,
        days_until_stockout: daysUntilStockout,
        supplier: supplier
          ? {
              id: supplier.id,
              name: supplier.name,
              contact_email: supplier.contactEmail
            }
          : null
      });
    }

    res.json({
      alerts,
      total_alerts: alerts.length
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch low stock alerts' });
  }
});
