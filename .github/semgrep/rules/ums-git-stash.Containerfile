FROM x
# ruleid: ums-git-stash
RUN git stash && true
# ok: ums-git-stash
RUN echo "no git stash here"
