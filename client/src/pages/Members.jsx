
import { useEffect, useMemo, useState } from "react";

const Members = () => {
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load Members from Backend
  useEffect(() => {
    const fetchMembers = async () => {
      try {
        const token =
          localStorage.getItem("token") ||
          sessionStorage.getItem("token");

        if (!token) {
          setError("Please login first.");
          return;
        }

        const response = await fetch(
          "https://bachelor-house-manager.onrender.com/api/admin/members",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Could not load members.",
          );
        }

        setMembers(
          data.members.map((member) => ({
            id: member._id,
            userId: member.userId,
            name: member.name,
            email: member.email,
            phone: member.phone || "",
            type: member.memberType,
            amount: member.monthlyBill,
            status: member.status,
          })),
        );
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchMembers();
  }, []);

  const residentCount = members.filter(
    (member) => member.type === "Resident",
  ).length;

  const outsideCount = members.filter(
    (member) => member.type === "Outside Member",
  ).length;

  const filteredMembers = useMemo(() => {
    return members.filter((member) =>
      `${member.name} ${member.email} ${member.phone} ${member.type}`
        .toLowerCase()
        .includes(search.toLowerCase()),
    );
  }, [members, search]);

  return (
    <div className="min-h-screen bg-slate-100 p-5 sm:p-8">
      {/* Page Header */}
      <header className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-medium text-blue-600">
          House Management / Members
        </p>

        <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
          Members Management
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Manage and monitor all house members from one place.
        </p>
      </header>

      {/* Members Overview */}
      <section className="mb-6">
        <h2 className="text-lg font-bold text-slate-800">
          Members Overview
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          A complete overview of your house members.
        </p>
      </section>

      {/* Summary Cards */}
      <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Total Members
          </p>

          <h3 className="mt-5 text-3xl font-extrabold text-slate-900">
            {loading ? "..." : members.length}
          </h3>

          <p className="mt-2 text-xs text-slate-400">
            Including Admin
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            House Residents
          </p>

          <h3 className="mt-5 text-3xl font-extrabold text-green-600">
            {loading ? "..." : residentCount}
          </h3>

          <p className="mt-2 text-xs text-slate-400">
            Including Admin
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Outside Members
          </p>

          <h3 className="mt-5 text-3xl font-extrabold text-amber-600">
            {loading ? "..." : outsideCount}
          </h3>

          <p className="mt-2 text-xs text-slate-400">
            Living outside the house
          </p>
        </div>
      </div>

      {/* Members List */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              All House Members
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Member information from database.
            </p>
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search members..."
            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 sm:w-64"
          />
        </div>

        {/* Loading */}
        {loading && (
          <div className="py-12 text-center text-slate-500">
            Loading members...
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-xl bg-red-50 p-5 text-center text-sm text-red-600">
            {error}
          </div>
        )}

        {/* Members Table */}
        {!loading && !error && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500">
                  <th className="px-4 py-4 font-medium">
                    Member
                  </th>

                  <th className="px-4 py-4 font-medium">
                    Member Type
                  </th>

                  <th className="px-4 py-4 font-medium">
                    Monthly Amount
                  </th>

                  <th className="px-4 py-4 font-medium">
                    Status
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredMembers.map((member) => (
                  <tr
                    key={member.id}
                    className="border-b border-slate-100 transition hover:bg-slate-50"
                  >
                    <td className="px-4 py-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-600">
                          {member.name.charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <p className="font-semibold text-slate-800">
                            {member.name}
                          </p>

                          <p className="text-xs text-slate-400">
                            {member.email}
                          </p>

                          <p className="text-xs text-slate-400">
                            {member.phone || "No phone added"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-5">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          member.type === "Resident"
                            ? "bg-green-50 text-green-600"
                            : "bg-amber-50 text-amber-600"
                        }`}
                      >
                        {member.type}
                      </span>
                    </td>

                    <td className="px-4 py-5 font-semibold text-slate-800">
                      ৳
                      {Number(member.amount).toLocaleString(
                        "en-IN",
                      )}
                    </td>

                    <td className="px-4 py-5">
                      <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-600">
                        {member.status}
                      </span>
                    </td>
                  </tr>
                ))}

                {filteredMembers.length === 0 && (
                  <tr>
                    <td
                      colSpan="4"
                      className="px-4 py-10 text-center text-slate-400"
                    >
                      No members found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default Members;
