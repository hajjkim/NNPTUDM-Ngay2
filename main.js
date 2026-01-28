
    const API = "http://localhost:3000";

// ====== POSTS ======

async function LoadPosts() {
  const res = await fetch(`${API}/posts`);
  const posts = await res.json();

  const body = document.getElementById("body_posts");
  body.innerHTML = "";

  for (const post of posts) {
    const deleted = post.isDeleted === true;

    body.innerHTML += `
      <tr class="${deleted ? "deleted" : ""}">
        <td>${post.id ?? ""}</td>
        <td>${escapeHtml(post.title ?? "")}</td>
        <td>${post.views ?? ""}</td>
        <td>${deleted ? "Yes" : "No"}</td>
        <td>
          <button class="btn-edit" onclick="FillPostForm('${post.id}')">Edit</button>
          <button class="btn-delete" onclick="SoftDeletePost('${post.id}')" ${deleted ? "disabled" : ""}>Delete</button>
          <button class="btn-restore" onclick="RestorePost('${post.id}')" ${deleted ? "" : "disabled"}>Restore</button>
        </td>
      </tr>
    `;
  }
}

// Khi bấm Edit: đổ dữ liệu lên form
async function FillPostForm(id) {
  const res = await fetch(`${API}/posts/${id}`);
  if (!res.ok) return;

  const post = await res.json();
  document.getElementById("post_id").value = post.id ?? "";
  document.getElementById("post_title").value = post.title ?? "";
  document.getElementById("post_views").value = post.views ?? "";
}

// Tạo mới: ID trống => tự tăng maxId + 1 và lưu dạng chuỗi
async function SavePost() {
  const idInput = document.getElementById("post_id").value.trim(); // cho phép trống
  const title = document.getElementById("post_title").value.trim();
  const viewsRaw = document.getElementById("post_views").value.trim();

  const views = viewsRaw === "" ? 0 : Number(viewsRaw);

  if (!title) {
    alert("Title không được để trống");
    return false;
  }
  if (Number.isNaN(views)) {
    alert("Views phải là số");
    return false;
  }

  // Nếu có id => update; nếu trống => create với maxId+1 (string)
  if (idInput) {
    // UPDATE (giữ isDeleted nếu có)
    const getItem = await fetch(`${API}/posts/${idInput}`);
    if (!getItem.ok) {
      alert("Không tìm thấy post để cập nhật");
      return false;
    }

    const old = await getItem.json();

    const res = await fetch(`${API}/posts/${idInput}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...old,
        title,
        views
      })
    });

    if (!res.ok) alert("Cập nhật thất bại");
  } else {
    // CREATE: lấy maxId
    const resAll = await fetch(`${API}/posts`);
    const posts = await resAll.json();

    const maxId = posts.reduce((max, p) => {
      const n = Number(p.id);
      return Number.isNaN(n) ? max : Math.max(max, n);
    }, 0);

    const newId = String(maxId + 1);

    const res = await fetch(`${API}/posts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: newId,            // ✅ lưu dạng chuỗi
        title,
        views,
        isDeleted: false      // ✅ mặc định chưa xoá
      })
    });

    if (!res.ok) alert("Tạo mới thất bại");
  }

  ClearPostForm();
  await LoadPosts();
  return false;
}

// Xoá mềm: PATCH isDeleted:true
async function SoftDeletePost(id) {
  const res = await fetch(`${API}/posts/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ isDeleted: true })
  });

  if (!res.ok) alert("Xoá mềm thất bại");
  await LoadPosts();
  return false;
}

// Khôi phục: PATCH isDeleted:false
async function RestorePost(id) {
  const res = await fetch(`${API}/posts/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ isDeleted: false })
  });

  if (!res.ok) alert("Restore thất bại");
  await LoadPosts();
  return false;
}

function ClearPostForm() {
  document.getElementById("post_id").value = "";
  document.getElementById("post_title").value = "";
  document.getElementById("post_views").value = "";
}

// ====== COMMENTS (CRUD toàn bộ + xoá mềm giống posts) ======

async function LoadComments() {
  const res = await fetch(`${API}/comments`);
  const comments = await res.json();

  const body = document.getElementById("body_comments");
  body.innerHTML = "";

  for (const c of comments) {
    const deleted = c.isDeleted === true;

    body.innerHTML += `
      <tr class="${deleted ? "deleted" : ""}">
        <td>${c.id ?? ""}</td>
        <td>${escapeHtml(c.text ?? "")}</td>
        <td>${c.postId ?? ""}</td>
        <td>${deleted ? "Yes" : "No"}</td>
        <td>
          <button class="btn-edit" onclick="FillCommentForm('${c.id}')">Edit</button>
          <button class="btn-delete" onclick="SoftDeleteComment('${c.id}')" ${deleted ? "disabled" : ""}>Delete</button>
          <button class="btn-restore" onclick="RestoreComment('${c.id}')" ${deleted ? "" : "disabled"}>Restore</button>
        </td>
      </tr>
    `;
  }
}

async function FillCommentForm(id) {
  const res = await fetch(`${API}/comments/${id}`);
  if (!res.ok) return;

  const c = await res.json();
  document.getElementById("cmt_id").value = c.id ?? "";
  document.getElementById("cmt_text").value = c.text ?? "";
  document.getElementById("cmt_postId").value = c.postId ?? "";
}

async function SaveComment() {
  const idInput = document.getElementById("cmt_id").value.trim(); // tạo mới => trống
  const text = document.getElementById("cmt_text").value.trim();
  const postId = document.getElementById("cmt_postId").value.trim(); // json-server demo lưu string cũng ok

  if (!text) {
    alert("Comment text không được để trống");
    return false;
  }
  if (!postId) {
    alert("postId không được để trống");
    return false;
  }

  if (idInput) {
    // UPDATE
    const getItem = await fetch(`${API}/comments/${idInput}`);
    if (!getItem.ok) {
      alert("Không tìm thấy comment để cập nhật");
      return false;
    }

    const old = await getItem.json();

    const res = await fetch(`${API}/comments/${idInput}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...old,
        text,
        postId
      })
    });

    if (!res.ok) alert("Cập nhật comment thất bại");
  } else {
    // CREATE: maxId + 1, id string
    const resAll = await fetch(`${API}/comments`);
    const comments = await resAll.json();

    const maxId = comments.reduce((max, c) => {
      const n = Number(c.id);
      return Number.isNaN(n) ? max : Math.max(max, n);
    }, 0);

    const newId = String(maxId + 1);

    const res = await fetch(`${API}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: newId,
        text,
        postId,
        isDeleted: false
      })
    });

    if (!res.ok) alert("Tạo comment thất bại");
  }

  ClearCommentForm();
  await LoadComments();
  return false;
}

async function SoftDeleteComment(id) {
  const res = await fetch(`${API}/comments/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ isDeleted: true })
  });

  if (!res.ok) alert("Xoá mềm comment thất bại");
  await LoadComments();
  return false;
}

async function RestoreComment(id) {
  const res = await fetch(`${API}/comments/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ isDeleted: false })
  });

  if (!res.ok) alert("Restore comment thất bại");
  await LoadComments();
  return false;
}

function ClearCommentForm() {
  document.getElementById("cmt_id").value = "";
  document.getElementById("cmt_text").value = "";
  document.getElementById("cmt_postId").value = "";
}

// ====== HELPERS ======
function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// init
window.addEventListener("DOMContentLoaded", async () => {
  await LoadPosts();
  await LoadComments();
});
