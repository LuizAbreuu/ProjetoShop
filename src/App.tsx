import { createBrowserRouter } from "react-router-dom";
import { Home } from './pages/home/Home';
import { Carrinho } from './pages/cart/Carrinho';
import { Details } from './pages/details/index';
import { NotFound } from './pages/notFound/NotFound';
import { Login } from './pages/auth/Login';
import { Register } from './pages/auth/Register';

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
        path: "*",
        element: <NotFound />
      }
    ]
  }
]);

export {router};