from sqlalchemy.orm import Session
from typing import List, Tuple
from app import models
from app.security import get_password_hash, verify_password


def create_user(db: Session, email: str, password: str, full_name: str = None):
    user = models.User(
        email=email,
        hashed_password=get_password_hash(password),
        full_name=full_name
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    
    # Assign default 'user' role if exists
    default_role = db.query(models.Role).filter(models.Role.name == "user").first()
    if default_role:
        user.roles.append(default_role)
        db.commit()
        db.refresh(user)
    
    return user


def get_user_by_email(db: Session, email: str):
    return db.query(models.User).filter(models.User.email == email).first()


def authenticate_user(db: Session, email: str, password: str):
    user = get_user_by_email(db, email)
    if not user:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user


def get_user_roles_and_permissions(db: Session, user_id: int) -> Tuple[List[str], List[str]]:
    """Returns tuple of (role_names, permission_strings)"""
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        return [], []
    
    role_names = [role.name for role in user.roles]
    permissions_set = set()
    
    for role in user.roles:
        for perm in role.permissions:
            permissions_set.add(f"{perm.module}:{perm.action}")

    # O papel admin tem acesso irrestrito, inclusive a módulos novos.
    if "admin" in role_names:
        permissions_set.add("*:*")
    
    return role_names, list(permissions_set)


def create_permission(db: Session, module: str, action: str, description: str = None):
    perm = models.Permission(module=module, action=action, description=description)
    db.add(perm)
    db.commit()
    db.refresh(perm)
    return perm


def create_role(db: Session, name: str, description: str = None, permission_ids: List[int] = None):
    role = models.Role(name=name, description=description)
    db.add(role)
    db.flush()
    
    if permission_ids:
        permissions = db.query(models.Permission).filter(models.Permission.id.in_(permission_ids)).all()
        role.permissions.extend(permissions)
    
    db.commit()
    db.refresh(role)
    return role


def init_default_permissions_and_roles(db: Session):
    """Sincroniza permissões e papéis padrão, inclusive módulos novos.

    Roda a cada inicialização: adiciona o que falta e nunca duplica o que já existe,
    para que um banco antigo receba os módulos criados depois dele (ex.: contabil).
    """

    # Define modules and their actions
    modules = {
        "users": ["create", "read", "update", "delete"],
        "roles": ["create", "read", "update", "delete"],
        "dashboard": ["read"],
        "compras": ["create", "read", "update", "delete"],
        "fornecedores": ["create", "read", "update", "delete"],
        "financeiro": ["create", "read", "update", "delete"],
        "materiais": ["create", "read", "update", "delete"],
        "reports": ["read", "export"],
        "admin": ["read"],  # Admin permission for dev tools and system administration
        "vendas": ["create", "read", "update", "delete"],  # Sales module permissions
        "contabil": ["create", "read", "update", "delete"],  # Accounting module permissions
    }
    
    # Cria apenas as permissões que ainda não existem.
    permissions = {(perm.module, perm.action): perm for perm in db.query(models.Permission).all()}
    criadas = 0
    for module, actions in modules.items():
        for action in actions:
            if (module, action) in permissions:
                continue
            perm = models.Permission(
                module=module,
                action=action,
                description=f"Permission to {action} {module}",
            )
            db.add(perm)
            db.flush()
            permissions[(module, action)] = perm
            criadas += 1
    if criadas:
        db.commit()

    por_chave = {f"{perm.module}:{perm.action}": perm for perm in permissions.values()}
    papeis = {role.name: role for role in db.query(models.Role).all()}

    def garantir_papel(nome: str, descricao: str, chaves: List[str]):
        """Cria o papel se faltar e acrescenta só as permissões ausentes."""
        role = papeis.get(nome)
        if role is None:
            role = models.Role(name=nome, description=descricao)
            db.add(role)
            db.flush()
            papeis[nome] = role

        atuais = {(perm.module, perm.action) for perm in role.permissions}
        for chave in chaves:
            perm = por_chave.get(chave)
            if perm is not None and (perm.module, perm.action) not in atuais:
                role.permissions.append(perm)

    todas = [f"{module}:{action}" for module, actions in modules.items() for action in actions]

    garantir_papel("admin", "Administrator with full access", todas)
    garantir_papel(
        "manager",
        "Manager with operational access",
        [
            chave for chave in todas
            if not chave.startswith("users:") and not chave.startswith("roles:")
        ] + ["users:read"],
    )
    garantir_papel(
        "comprador",
        "Purchasing agent with buying permissions",
        [
            "dashboard:read", "compras:create", "compras:read", "compras:update",
            "fornecedores:create", "fornecedores:read", "fornecedores:update",
            "materiais:read",
        ],
    )
    garantir_papel(
        "financeiro",
        "Financial operations access",
        [
            "dashboard:read", "financeiro:create", "financeiro:read", "financeiro:update",
            "compras:read", "fornecedores:read", "reports:read", "reports:export",
        ],
    )
    garantir_papel(
        "almoxarife",
        "Warehouse keeper with materials access",
        ["dashboard:read", "materiais:create", "materiais:read", "materiais:update", "compras:read"],
    )
    garantir_papel(
        "user",
        "Basic user with limited access",
        ["dashboard:read", "compras:read", "materiais:read"],
    )

    db.commit()

