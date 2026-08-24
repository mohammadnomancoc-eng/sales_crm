const bcrypt = require("bcrypt");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const User = require("./models/User");
const Customer = require("./models/Customer");
const Product = require("./models/Product");
const Order = require("./models/Order");
const OrderItem = require("./models/OrderItem");
const mongoose = require("mongoose");

dotenv.config();

const SALT_ROUNDS = 10;

const daysAgo = (days) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
};

const usersData = [
  { name: "Noman Admin", email: "admin@crm.com", password: "admin123", role: "admin" },
  { name: "Noman Agent", email: "agent@crm.com", password: "agent123", role: "sales_agent" },
];

const productsData = [
  { name: "Laptop Pro 15", category: "Electronics", price: 85000, stock: 50 },
  { name: "Wireless Mouse", category: "Electronics", price: 1200, stock: 200 },
  { name: "Office Chair", category: "Furniture", price: 12000, stock: 30 },
  { name: "Standing Desk", category: "Furniture", price: 25000, stock: 20 },
  { name: "Noise Cancelling Headphones", category: "Electronics", price: 8500, stock: 75 },
  { name: "Mechanical Keyboard", category: "Electronics", price: 4500, stock: 100 },
];

const buildCustomers = (adminId, agentId) => [
  { name: "Priya Sharma", email: "priya.sharma@email.com", phone: "9876543210", city: "Mumbai", assignedAgent: adminId },
  { name: "Rajesh Kumar", email: "rajesh.kumar@email.com", phone: "9823456789", city: "Delhi", assignedAgent: adminId },
  { name: "Anita Desai", email: "anita.desai@email.com", phone: "9812345670", city: "Pune", assignedAgent: adminId },
  { name: "Vikram Mehta", email: "vikram.mehta@email.com", phone: "9845612378", city: "Nagpur", assignedAgent: agentId },
  { name: "Deepa Nair", email: "deepa.nair@email.com", phone: "9867890123", city: "Bangalore", assignedAgent: agentId },
  { name: "Arjun Reddy", email: "arjun.reddy@email.com", phone: "9834567890", city: "Hyderabad", assignedAgent: agentId },
];

const buildOrders = (customers, users, products) => {
  const [admin, agent] = users;
  const [priya, rajesh, anita, vikram, deepa, arjun] = customers;
  const [laptop, mouse, chair, desk, headphones, keyboard] = products;

  return [
    {
      customer: priya._id,
      createdBy: admin._id,
      status: "DELIVERED",
      createdAt: daysAgo(55),
      items: [
        { product: laptop._id, quantity: 1, purchasePrice: laptop.price },
        { product: mouse._id, quantity: 2, purchasePrice: mouse.price },
      ],
    },
    {
      customer: vikram._id,
      createdBy: agent._id,
      status: "SHIPPED",
      createdAt: daysAgo(45),
      items: [
        { product: chair._id, quantity: 1, purchasePrice: chair.price },
        { product: desk._id, quantity: 1, purchasePrice: desk.price },
        { product: keyboard._id, quantity: 2, purchasePrice: keyboard.price },
      ],
    },
    {
      customer: rajesh._id,
      createdBy: admin._id,
      status: "CONFIRMED",
      createdAt: daysAgo(35),
      items: [
        { product: headphones._id, quantity: 3, purchasePrice: headphones.price },
      ],
    },
    {
      customer: deepa._id,
      createdBy: agent._id,
      status: "DELIVERED",
      createdAt: daysAgo(30),
      items: [
        { product: laptop._id, quantity: 1, purchasePrice: laptop.price },
        { product: keyboard._id, quantity: 1, purchasePrice: keyboard.price },
      ],
    },
    {
      customer: anita._id,
      createdBy: admin._id,
      status: "PENDING",
      createdAt: daysAgo(20),
      items: [
        { product: desk._id, quantity: 1, purchasePrice: desk.price },
      ],
    },
    {
      customer: arjun._id,
      createdBy: agent._id,
      status: "CANCELLED",
      createdAt: daysAgo(15),
      items: [
        { product: mouse._id, quantity: 3, purchasePrice: mouse.price },
        { product: headphones._id, quantity: 1, purchasePrice: headphones.price },
      ],
    },
    {
      customer: priya._id,
      createdBy: admin._id,
      status: "SHIPPED",
      createdAt: daysAgo(7),
      items: [
        { product: laptop._id, quantity: 1, purchasePrice: laptop.price },
        { product: headphones._id, quantity: 2, purchasePrice: headphones.price },
        { product: mouse._id, quantity: 1, purchasePrice: mouse.price },
      ],
    },
    {
      customer: vikram._id,
      createdBy: agent._id,
      status: "PENDING",
      createdAt: daysAgo(2),
      items: [
        { product: chair._id, quantity: 2, purchasePrice: chair.price },
      ],
    },
  ];
};

const seed = async () => {
  try {
    await connectDB();

    await Promise.all([
      User.deleteMany(),
      Customer.deleteMany(),
      Product.deleteMany(),
      Order.deleteMany(),
      OrderItem.deleteMany(),
    ]);

    const hashedUsers = await Promise.all(
      usersData.map(async (u) => ({
        name: u.name,
        email: u.email,
        passwordHash: await bcrypt.hash(u.password, SALT_ROUNDS),
        role: u.role,
      }))
    );
    const users = await User.insertMany(hashedUsers);

    const products = await Product.insertMany(productsData);

    const customersData = buildCustomers(users[0]._id, users[1]._id);
    const customers = await Customer.insertMany(customersData);

    const ordersData = buildOrders(customers, users, products);

    let totalItems = 0;
    for (const orderData of ordersData) {
      const totalAmount = orderData.items.reduce(
        (sum, item) => sum + item.purchasePrice * item.quantity,
        0
      );

      const order = await Order.create({
        customer: orderData.customer,
        createdBy: orderData.createdBy,
        status: orderData.status,
        totalAmount,
        createdAt: orderData.createdAt,
      });

      const orderItems = orderData.items.map((item) => ({
        order: order._id,
        product: item.product,
        quantity: item.quantity,
        purchasePrice: item.purchasePrice,
      }));

      await OrderItem.insertMany(orderItems);
      totalItems += orderItems.length;
    }

    console.error("--- Seed complete ---");
    console.error(`Users:      ${users.length}`);
    console.error(`Products:   ${products.length}`);
    console.error(`Customers:  ${customers.length}`);
    console.error(`Orders:     ${ordersData.length}`);
    console.error(`OrderItems: ${totalItems}`);

    await mongoose.disconnect();
  } catch (error) {
    console.error(`Seed failed: ${error.message}`);
    process.exit(1);
  }
};

seed();
