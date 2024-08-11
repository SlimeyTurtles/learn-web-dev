
function addCommentToScreen(data, container) {
  let commentFragment = document.createElement('template');

  commentFragment.innerHTML = 
    `<div classname="comment">
          <div class="row">
              <img class="" width="50px" height="50px" src="/public/icons/frog1.jpg">
              <div class="column">
                  <p><strong>${data.username}</strong> ${(new Date()).toLocaleString(
                    'en-US', { dateStyle: 'long', timeStyle: 'medium' }
                  )}</p>
                  <p>${data.text}</p>
              </div>
          </div>
      </div>`;

  container.appendChild(commentFragment.content.firstChild);
}


const likeButton = document.getElementById('like-button');
const commentButton = document.getElementById('comment-button');

if (likeButton) {
  likeButton.addEventListener('click', async function(ev) {
    try {
      const postId = ev.currentTarget.dataset.postid;
      var resp = await fetch(`/posts/like/${postId}`, {method: 'POST'});
      var data = await resp.json();
      if ((data.status) == "success") {
        document.getElementById('like-count').innerHTML = data.likeCount;
      }
    } catch (error) {
      console.log(error);
    }
  })
}

if (commentButton) {
    commentButton.addEventListener('click', async function() {
      const text = document.getElementById('comment-text').value;
      if (!text) return;
      try {
        const postId = commentButton.dataset.postid;
        console.log(text);
        var resp = await fetch('/comments/create', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ postId, text })
        });

        var data = await resp.json();

        if (data.status == "success") {
          addCommentToScreen(data, document.getElementById('comments-list'));
        }
        console.log(data);
      } catch (error) {
        console.log(error);
      }
    });
}