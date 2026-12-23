import { createBrowserRouter } from "react-router-dom";
import { Home } from './pages/home/Home';
import { Carrinho } from './pages/cart/Carrinho';
import { Details } from './pages/details/index';
import { NotFound } from './pages/notFound/NotFound';
import { Login } from './pages/auth/Login';
import { Register } from './pages/auth/Register';
import { OrderDetails } from './pages/orders/OrderDetails';
import { Orders } from './pages/orders/Orders';
import { PrivateRoute } from './pages/auth/PrivateRoute';

import { Layout } from "./components/layout/Layout";

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      {
        path: "/",
        element: <Home />
      },
      {
        path: "/cart",
        element: <Carrinho />
      },
      {
        path: "/product/:id",
        element: <Details />
      },
      {
        path: "/login",
        element: <Login />
      },
      {
        path: "/register",
        element: <Register />
      },
      {
        element: <PrivateRoute />,
        children: [
          {
            path: "/orders",
            element: <Orders />
          },
          {
            path: "/orders/:id",
            element: <OrderDetails />
          }
        ]
      },
      {
        path: "*",
        element: <NotFound />
      }
    ]
  }
]);

export {router};