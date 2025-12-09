const catchAsyncErrors = require("../Middlewares/catchAsyncErrors");
const Order = require("../Models/order.model");
const ErrorHandler = require("../Utils/handleError");
const Product = require('../Models/product.model')
const sendEmail = require('../Utils/sendEmail');
const User = require("../Models/user.model");

const createOrder = catchAsyncErrors(async (req, res, next) => {

    const {

        name,
        country,
        address,
        phone,
        city,
        user,
        orderItems,
        totalPrice,
        totalProducts,
        paymentMethod,
        shippingMethod


    } = req.body

    const order = await Order.create({

        name,
        country,
        address,
        phone,
        city,
        user,
        totalPrice,
        totalProducts,
        orderItems,
        shippingMethod,
        paymentMethod

    })

    try {
        const loggedInUser = await User.findById(req.user.id).select('email');
        if (!loggedInUser) throw new Error('User not found');
        const orderItemsHtml = orderItems.map(item => `
            <tr>
            <td style="padding: 8px; border-bottom: 1px solid #ddd;">${item.name}</td>
            <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: center;">${item.qty}</td>
            <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">₹${(
                item.price * item.qty
            ).toFixed(2)}</td>
          </tr>
            `)
            .join('');
        const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; border-radius: 10px;">
        <h2 style="color: #10b981;">Thank You for Your Order! Order Confirmed</h2>
        <p>Hi <strong>${name}</strong>,</p>
        <p>Your order has been successfully placed!</p>
        
        <h3>Order Details</h3>
        <p><strong>Order ID:</strong> #${order._id}</p>
        <p><strong>Total Amount:</strong> <span style="font-size: 1.2em; color: #10b981;">₹${totalPrice.toFixed(
            2
        )}</span></p>
        <p><strong>Payment Method:</strong> ${paymentMethod}</p>
        <p><strong>Shipping:</strong> ${shippingMethod}</p>
        
        <h3>Items Ordered</h3>
        <table style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="background: #f3f4f6;">
              <th style="padding: 10px; text-align: left;">Product</th>
              <th style="padding: 10px;">Qty</th>
              <th style="padding: 10px; text-align: right;">Price</th>
            </tr>
          </thead>
          <tbody>
            ${orderItemsHtml}
          </tbody>
        </table>
        
        <h3>Shipping Address</h3>
        <p>
          ${name}<br>
          ${address}, ${city}<br>
          ${country} - ${phone}
        </p>
        
        <p>We’ll notify you when your order ships!</p>
        <p style="color: #666; font-size: 0.9em;">— Team EcomApp</p>
      </div>
    `;
        sendEmail({
            to: loggedInUser.email,
            subject: `Order Confirmed - #${order._id}`,
            html: emailHtml,
        }).catch((err) => {
            console.log('Email failed (non-blocking):', err.message)
        })
    } catch (error) {
        console.log('Email sending failed (ignored):', error.message);
    }

    return res.status(201).json({
        success: true,
        message: 'Order created Successfully! Confirmation email sent. ',
        order,
    });
})

//  --- for user 
const getSingleOrder = catchAsyncErrors(async (req, res, next) => {

    if (!req.param.id) {

        return next(new ErrorHandler('Select order ', 400))

    }

    const order = await Order.findbyId(req.params.id).populate('user', 'username email');

    if (!order) {

        return next(new ErrorHandler('order not found', 404))
    }

    return res.status(200).json({

        success: true,
        message: 'Order found ',
        order
    })
})
// for user
const getAllOrders = catchAsyncErrors(async (req, res, next) => {



    const order = await Order.find({ user: req.user.id });


    return res.status(200).json({

        success: true,
        message: 'All Order  ',
        order
    })
})

const Orders = catchAsyncErrors(async (req, res, next) => {

    if (req.user.role !== 'admin') {

        return next(new ErrorHandler(403, 'Un-Otherized'))
    }

    const Orders = await Order.find();

    return res.status(200).json({

        success: true,
        Orders
    })
})

const updateStatus = catchAsyncErrors(async (req, res, next) => {

    if (req.user.role !== 'admin') {

        return next(new ErrorHandler('Un-Otherized', 403))
    }

    const { id } = req.params;
    const { orderStatus } = req.body;

    if (!id) {

        return next(new ErrorHandler('Bad Request', 400))
    }

    const order = await Order.findByIdAndUpdate(id, {
        orderStatus

    }, { new: true });

    if (!order) {

        return res.status(404).json({

            success: false,
            message: "Order not found"
        })
    }

    // store ids of products 
    const orderItems = order?.orderItems.map((item) => (
        {
            product: item?.product,
            quantity: item?.quantity
        }
    ));

    //     [
    //   { product: new ObjectId('6830a35d2155c38f4336c309'), quantity: 1 },
    //   { product: new ObjectId('6830a4742155c38f4336c30b'), quantity: 1 }
    //     ]   

    if (order.orderStatus === 'delivered') {

        await Promise.all(orderItems.map(async (p) => {

            const product = await Product.findById(p.product);

            if (!product) {

                return next(new ErrorHandler('Product not found', 404));
            }

            product.stock -= p.quantity;

            await product.save();

        })

        )

    }

    console.log(orderItems)

    return res.status(200).json({

        success: true,
        message: "Status updated Successfully !"
    })
})


module.exports = { createOrder, getSingleOrder, getAllOrders, Orders, updateStatus }