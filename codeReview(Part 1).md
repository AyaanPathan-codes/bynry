Part 1: Code Review & Debugging
Issues Identified in the Given Code
When I first looked at the code, it looked fine at a basic level and it compiles, but after going through it carefully, there are several technical and business logic issues that could cause problems in production.
1. Missing input validation
The code directly accesses values from request.json without checking if:
•	the request body exists
•	required fields are present
If any field like sku, price, or warehouse_id is missing, the API will crash.
Impact:
This can lead to errors in production and makes the API unreliable when clients send bad or incomplete data.
2. SKU uniqueness is not enforced
According to the requirements, SKU must be unique across the platform, but the code does not check for duplicate SKUs before creating a product.
Impact:
Duplicate SKUs can be created, which can cause confusion in inventory tracking, reporting, and integrations with other systems.
3. Incorrect assumption about product–warehouse relationship
The product is being created with a warehouse_id, which assumes that a product belongs to only one warehouse. However, products can exist in multiple warehouses.
Impact:
This design limits scalability and makes it harder to manage the same product across different warehouses in the future.
4. Multiple database commits without transaction handling
The code commits the product creation and inventory creation in two separate commits.
Impact:
If the product is created successfully but inventory creation fails, the database will be left in an inconsistent state .
5. No validation for warehouse existence
The code assumes that the provided warehouse_id always exists.
Impact:
Inventory records may reference non-existent warehouses, leading to broken relationships or database integrity issues.
6. Price handling may cause precision issues
The price value is used directly without ensuring proper decimal handling.
Impact:
Using floating-point values for prices can cause precision issues, especially in billing and financial reports.
7. Initial quantity is not validated
There is no validation to ensure that initial_quantity is non-negative or even present.
Impact:
This can result in negative inventory values or incorrect stock levels.
Corrected Version
@app.route('/api/products', methods=['POST'])
def create_product():
    data = request.get_json()
    if not data:
        return {"error": "Invalid request body"}, 400

    required_fields = ['name', 'sku', 'price', 'warehouse_id']
    for field in required_fields:
        if field not in data:
            return {"error": f"{field} is required"}, 400

    warehouse = Warehouse.query.get(data['warehouse_id'])
    if not warehouse:
        return {"error": "Warehouse not found"}, 404

    try:
        product = Product(
            name=data['name'],
            sku=data['sku'],
            price=Decimal(str(data['price']))
        )

        db.session.add(product)
        db.session.flush()  # get product.id before commit

        if 'initial_quantity' in data:
            inventory = Inventory(
                product_id=product.id,
                warehouse_id=data['warehouse_id'],
                quantity=max(0, data['initial_quantity'])
            )
            db.session.add(inventory)

        db.session.commit()

    except IntegrityError:
        db.session.rollback()
        return {"error": "SKU already exists"}, 409

    except Exception:
        db.session.rollback()
        return {"error": "Unexpected error occurred"}, 500

    return {
        "message": "Product created successfully",
        "product_id": product.id
    }, 201
    
Explanation
•	Prevents crashes due to missing input
•	Handles SKU uniqueness properly
•	Uses a single transaction for consistency
•	Avoids tying a product to a single warehouse
•	Handles price and inventory values more safely

