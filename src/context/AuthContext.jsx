import React, { createContext, Component } from "react";
import { account } from "../appwrite/config";

export const AuthContext = createContext();

export class AuthProvider extends Component {
  state = {
    user: null,
    loading: true,
    error: null
  };

  componentDidMount = async () => {
    try {
      const user = await account.get();
      this.setState({ user, loading: false });
    } catch (err) {
      this.setState({ user: null, loading: false, error: err.message });
    }
  };

  login = async (email, password) => {
    try {
      const session = await account.createEmailSession(email, password);
      const user = await account.get();
      this.setState({ user, error: null });
      return user;
    } catch (err) {
      this.setState({ error: err.message });
      throw err;
    }
  };

  logout = async () => {
    try {
      await account.deleteSession("current");
      this.setState({ user: null });
    } catch (err) {
      this.setState({ error: err.message });
    }
  };

  render() {
    const { children } = this.props;
    return (
      <AuthContext.Provider
        value={{
          ...this.state,
          login: this.login,
          logout: this.logout
        }}
      >
        {children}
      </AuthContext.Provider>
    );
  }
}
