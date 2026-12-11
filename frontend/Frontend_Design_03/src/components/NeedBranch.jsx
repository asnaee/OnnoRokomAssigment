import { Link } from "react-router-dom";
import { useBranch } from "../BranchContext";
import Notice from "./Notice";

// branch ছাড়া কাজ করা যায় না এমন পেজে উপরে দেখানো হয়
export default function NeedBranch() {
  const { branch, loading, error, reload } = useBranch();
  if (loading || branch) return null;
  if (error) {
    return (
      <Notice kind="error">
        Branch-এর তালিকা আনা যায়নি: {error}{" "}
        <button type="button" className="link-btn" onClick={reload}>আবার চেষ্টা করুন</button>
      </Notice>
    );
  }
  return (
    <Notice kind="error">
      কোনো branch নেই। আগে <Link to="/setup">Setup</Link> থেকে একটা branch তৈরি করুন।
    </Notice>
  );
}
