Tables
Company
•	id (PK)
•	name
•	created_at
Warehouse
•	id (PK)
•	company_id (FK)
•	name
•	location
Product
•	id (PK)
•	company_id (FK)
•	name
•	sku (UNIQUE)
•	price (DECIMAL)
•	product_type
•	low_stock_threshold
•	created_at
Inventory
•	id (PK)
•	product_id (FK)
•	warehouse_id (FK)
•	quantity
•	updated_at
•	UNIQUE(product_id, warehouse_id)
Inventory Movements
Used to track inventory changes.
•	id (PK)
•	product_id
•	warehouse_id
•	quantity_change
•	reason
•	created_at
Supplier
•	id (PK)
•	name
•	contact_email
Product Supplier
•	product_id
•	supplier_id
•	lead_time_days
Product Bundles
•	bundle_id
•	component_product_id
•	quantity



Questions
If I were working with the product team, I would ask:
1.	Is SKU unique globally or per company?
2.	Can a product have multiple suppliers?
3.	How is “recent sales activity” defined?
4.	Are negative inventory values ever allowed?
5.	How should bundles affect inventory deduction?

Design Decisions
1.	Inventory is separated from Product to support multiple warehouses
2.	Inventory history is stored for auditing and analytics
3.	Unique constraints are used to prevent duplicate records
4.	Decimal is used for price to avoid precision issues

