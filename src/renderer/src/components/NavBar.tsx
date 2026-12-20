import { Link } from 'react-router-dom'

function NavBar(): React.JSX.Element {
  return (
    <nav>
      <Link to="/" className="btn btn--text nav-link" title="Question (Alt+1)">
        Question <span className="shortcut">Alt+1</span>
      </Link>
      <Link to="/courses" className="btn btn--text nav-link" title="Courses (Alt+2)">
        Courses <span className="shortcut">Alt+2</span>
      </Link>
      <Link
        to="/questions-sheet"
        className="btn btn--text nav-link"
        title="Questions Sheet (Alt+3)"
      >
        Questions Sheet <span className="shortcut">Alt+3</span>
      </Link>
      <Link to="/settings" className="btn btn--text nav-link" title="Settings (Alt+4)">
        Settings <span className="shortcut">Alt+4</span>
      </Link>
      <Link to="/new-question" className="btn btn--text nav-link" title="Nouvelle question (Alt+5)">
        Nouvelle question <span className="shortcut">Alt+5</span>
      </Link>
    </nav>
  )
}

export default NavBar
